import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker, Polygon, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { saveCurrentUserLocation } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { spacing } from '../theme/spacing';
import type { Coord, LandPlot, RootStackParamList, SavedLandSelection } from '../types';
import {
  formatAcres,
  metersBetween,
  polygonAreaSqMeters,
  polygonCenter,
  toAcres,
  toHectares,
} from '../utils/geo';

type Props = NativeStackScreenProps<RootStackParamList, 'Location'>;

type SearchHit = {
  display_name: string;
  lat: string;
  lon: string;
};

const DEFAULT_REGION = {
  latitude: 23.0225,
  longitude: 72.5714,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

function VertexDot({
  coordinate,
  isFirst,
  onPress,
}: {
  coordinate: Coord;
  isFirst: boolean;
  onPress?: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setTracksViewChanges(false), 80);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      tappable={isFirst}
      onPress={isFirst ? onPress : undefined}
    >
      <View style={isFirst ? styles.firstVertex : styles.vertexDot} />
    </Marker>
  );
}

export function LocationSelectScreen({ navigation, route }: Props) {
  const fromProfile = route.params?.from === 'profile';
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const mapRef = useRef<MapView>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDrawingRef = useRef(false);
  const pointsRef = useRef<Coord[]>([]);
  const landsRef = useRef<LandPlot[]>([]);
  const deviceLocationRef = useRef<Coord | null>(null);
  const regionDeltaRef = useRef(DEFAULT_REGION.latitudeDelta);
  const ignoreMapPressRef = useRef(false);

  const [isDrawing, setIsDrawing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [deviceLocation, setDeviceLocation] = useState<Coord | null>(null);
  const [currentPoints, setCurrentPoints] = useState<Coord[]>([]);
  const [lands, setLands] = useState<LandPlot[]>([]);

  useEffect(() => {
    requestAndCenterGps(false);

    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }
    };
  }, []);

  async function persistSelection(payload: SavedLandSelection, completed = false) {
    await saveCurrentUserLocation(payload, { completed });
  }

  function payloadFrom(
    location: Coord | null,
    plots: LandPlot[] | null,
  ): SavedLandSelection {
    const closedPlots = plots && plots.length > 0 ? plots : null;
    return {
      savedAt: new Date().toISOString(),
      deviceLocation: location,
      lands: closedPlots,
      totalAreaAcres: closedPlots
        ? closedPlots.reduce((sum, land) => sum + land.areaAcres, 0)
        : null,
      totalAreaHectares: closedPlots
        ? closedPlots.reduce((sum, land) => sum + land.areaHectares, 0)
        : null,
      hasLandArea: Boolean(closedPlots),
    };
  }

  async function requestAndCenterGps(showAlerts: boolean): Promise<Coord | null> {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        if (showAlerts) {
          Alert.alert('Location needed', 'Please allow location so we can find your farm.');
        }
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const nextLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      deviceLocationRef.current = nextLocation;
      setDeviceLocation(nextLocation);
      mapRef.current?.animateToRegion({
        ...nextLocation,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      persistSelection(payloadFrom(nextLocation, landsRef.current)).catch(() => {});
      return nextLocation;
    } catch {
      if (showAlerts) {
        Alert.alert('GPS error', 'Could not read your current location. Try search instead.');
      }
      return null;
    } finally {
      setGpsLoading(false);
    }
  }

  function closeThresholdMeters() {
    return Math.max(22, regionDeltaRef.current * 111000 * 0.03);
  }

  function commitLand(points: Coord[]) {
    if (points.length < 3) {
      return;
    }

    const areaSqMeters = polygonAreaSqMeters(points);
    const plot: LandPlot = {
      id: `${Date.now()}`,
      coordinates: points,
      areaSqMeters,
      areaAcres: toAcres(areaSqMeters),
      areaHectares: toHectares(areaSqMeters),
      center: polygonCenter(points),
    };

    setLands((current) => {
      const nextLands = [...current, plot];
      landsRef.current = nextLands;
      persistSelection(payloadFrom(deviceLocationRef.current, nextLands)).catch(() => {});
      return nextLands;
    });
    pointsRef.current = [];
    setCurrentPoints([]);
    isDrawingRef.current = false;
    setIsDrawing(false);
  }

  function handleMapPress(coordinate: Coord) {
    if (ignoreMapPressRef.current) {
      ignoreMapPressRef.current = false;
      return;
    }
    if (!isDrawingRef.current) {
      return;
    }

    const points = pointsRef.current;
    if (points.length >= 3 && metersBetween(coordinate, points[0]) <= closeThresholdMeters()) {
      commitLand(points);
      return;
    }

    const next = [...points, coordinate];
    pointsRef.current = next;
    setCurrentPoints(next);
  }

  function onFirstPointPress() {
    ignoreMapPressRef.current = true;
    if (pointsRef.current.length >= 3) {
      commitLand(pointsRef.current);
    }
  }

  function startDrawing() {
    isDrawingRef.current = true;
    setIsDrawing(true);
    pointsRef.current = [];
    setCurrentPoints([]);
    setSearchHits([]);
    Keyboard.dismiss();
  }

  function removeLand(id: string) {
    setLands((current) => {
      const nextLands = current.filter((land) => land.id !== id);
      landsRef.current = nextLands;
      persistSelection(payloadFrom(deviceLocationRef.current, nextLands)).catch(() => {});
      return nextLands;
    });
  }

  function clearAll() {
    setLands([]);
    landsRef.current = [];
    pointsRef.current = [];
    setCurrentPoints([]);
    isDrawingRef.current = false;
    setIsDrawing(false);
    persistSelection(payloadFrom(deviceLocationRef.current, [])).catch(() => {});
  }

  function onSearchChange(value: string) {
    setSearchText(value);
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }

    if (value.trim().length < 2) {
      setSearchHits([]);
      return;
    }

    searchTimer.current = setTimeout(() => {
      searchPlaces(value.trim());
    }, 300);
  }

  async function searchPlaces(query: string) {
    const indiaQuery = query.toLowerCase().includes('india') ? query : `${query}, India`;

    try {
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(indiaQuery)}&limit=8&lang=en&lat=22.5&lon=79&bbox=68.1,6.5,97.4,37.1`;
      const response = await fetch(photonUrl);
      const json = (await response.json()) as {
        features?: Array<{
          geometry: { coordinates: [number, number] };
          properties: {
            name?: string;
            city?: string;
            county?: string;
            state?: string;
            countrycode?: string;
          };
        }>;
      };

      const hits = (json.features ?? [])
        .filter((feature) => {
          const code = feature.properties.countrycode;
          return !code || code.toUpperCase() === 'IN';
        })
        .map((feature) => {
          const [lon, lat] = feature.geometry.coordinates;
          const parts = [
            feature.properties.name,
            feature.properties.city,
            feature.properties.county,
            feature.properties.state,
          ].filter(Boolean);
          return {
            display_name: [...new Set(parts)].join(', '),
            lat: String(lat),
            lon: String(lon),
          };
        })
        .filter((hit) => hit.display_name.length > 0);

      if (hits.length > 0) {
        setSearchHits(hits);
        return;
      }
    } catch {
      // Try the fallback below.
    }

    try {
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=in&q=${encodeURIComponent(indiaQuery)}`;
      const response = await fetch(nominatimUrl);
      const data = (await response.json()) as SearchHit[];
      setSearchHits(Array.isArray(data) ? data : []);
    } catch {
      setSearchHits([]);
    }
  }

  async function searchOnSubmit() {
    const query = searchText.trim();
    if (query.length < 2) {
      return;
    }

    await searchPlaces(query);

    try {
      const results = await Location.geocodeAsync(`${query}, India`);
      if (results.length > 0) {
        mapRef.current?.animateToRegion({
          latitude: results[0].latitude,
          longitude: results[0].longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
        setSearchHits([]);
        Keyboard.dismiss();
      }
    } catch {
      // Keep suggestion list if geocode is unavailable.
    }
  }

  function jumpToSearchHit(hit: SearchHit) {
    const latitude = Number(hit.lat);
    const longitude = Number(hit.lon);
    setSearchText(hit.display_name);
    setSearchHits([]);
    Keyboard.dismiss();
    mapRef.current?.animateToRegion({
      latitude,
      longitude,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    });
  }

  const totalAreaAcres = lands.reduce((sum, land) => sum + land.areaAcres, 0);
  const totalAreaHectares = lands.reduce((sum, land) => sum + land.areaHectares, 0);

  async function handleOk() {
    if (isSaving) {
      return;
    }

    if (isDrawingRef.current) {
      Alert.alert(
        'Finish your land first',
        'Tap your first point again to close the field, or tap GPS only if you do not want to mark land.',
      );
      return;
    }

    if (landsRef.current.length === 0) {
      Alert.alert('Select your land', 'Mark at least one field, then tap OK. Or use GPS only.');
      return;
    }

    setIsSaving(true);
    try {
      await persistSelection(payloadFrom(deviceLocationRef.current, landsRef.current), true);
      if (fromProfile) {
        navigation.goBack();
      } else {
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
      }
    } catch {
      Alert.alert('Could not save', 'Please try OK again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleGpsOnly() {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    try {
      const location = deviceLocationRef.current ?? (await requestAndCenterGps(true));
      if (!location) {
        return;
      }

      await persistSelection({
        savedAt: new Date().toISOString(),
        deviceLocation: location,
        lands: null,
        totalAreaAcres: null,
        totalAreaHectares: null,
        hasLandArea: false,
      }, true);
      if (fromProfile) {
        navigation.goBack();
      } else {
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
      }
    } catch {
      Alert.alert('Could not save', 'Please try GPS only again.');
    } finally {
      setIsSaving(false);
    }
  }

  const drawingLine = currentPoints.length > 1 ? currentPoints : [];

  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        mapType="satellite"
        initialRegion={DEFAULT_REGION}
        showsUserLocation={deviceLocation !== null}
        showsMyLocationButton={false}
        showsCompass={false}
        showsScale={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        moveOnMarkerPress={false}
        onRegionChangeComplete={(region) => {
          regionDeltaRef.current = region.latitudeDelta;
        }}
        onPress={(event) => handleMapPress(event.nativeEvent.coordinate)}
      >
        {lands.map((land) => (
          <Polygon
            key={land.id}
            coordinates={land.coordinates}
            strokeColor="#FFFFFF"
            fillColor="rgba(7, 91, 32, 0.4)"
            strokeWidth={3}
            tappable={false}
          />
        ))}
        {isDrawing && drawingLine.length > 1 ? (
          <Polyline coordinates={drawingLine} strokeColor="#FFFFFF" strokeWidth={3} />
        ) : null}
        {isDrawing
          ? currentPoints.map((point, index) => (
              <VertexDot
                key={`point-${index}`}
                coordinate={point}
                isFirst={index === 0}
                onPress={onFirstPointPress}
              />
            ))
          : null}
      </MapView>

      <View
        pointerEvents="box-none"
        style={[styles.topChrome, { top: insets.top + 8 }]}
      >
        <TextInput
          value={searchText}
          onChangeText={onSearchChange}
          onSubmitEditing={searchOnSubmit}
          placeholder="Search city or location in India..."
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {searchHits.length > 0 ? (
          <View style={styles.searchList}>
            {searchHits.map((hit) => (
              <Pressable
                key={`${hit.lat}-${hit.lon}-${hit.display_name}`}
                onPress={() => jumpToSearchHit(hit)}
                style={styles.searchHit}
              >
                <Text style={styles.searchHitText}>{hit.display_name}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.toolbar}>
          <Pressable
            onPress={() => requestAndCenterGps(true)}
            style={styles.toolButton}
            accessibilityRole="button"
            accessibilityLabel="Use GPS"
          >
            {gpsLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.toolButtonText}>Use GPS</Text>
            )}
          </Pressable>
          <Pressable
            onPress={startDrawing}
            style={[styles.toolButton, isDrawing && styles.toolButtonActive]}
            accessibilityRole="button"
          >
            <Text style={styles.toolButtonText}>{isDrawing ? 'Drawing...' : 'Draw land'}</Text>
          </Pressable>
          <Pressable onPress={clearAll} style={[styles.toolButton, styles.clearButton]}>
            <Text style={styles.toolButtonText}>Clear</Text>
          </Pressable>
        </View>

        {isDrawing ? (
          <Text style={styles.hintText}>
            {currentPoints.length < 3
              ? `Tap corners of your field. ${3 - currentPoints.length} more point${3 - currentPoints.length === 1 ? '' : 's'} needed.`
              : 'Shape stays open. Tap more corners, then tap the first point (bigger green) to close.'}
          </Text>
        ) : null}
      </View>

      <View style={[styles.bottomCard, { bottom: Math.max(insets.bottom, 10) }]}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total area</Text>
          <Text style={styles.totalValue}>{formatAcres(totalAreaAcres)}</Text>
        </View>
        <Text style={styles.hectareText}>{totalAreaHectares.toFixed(2)} hectares</Text>

        <ScrollView style={styles.landList} nestedScrollEnabled>
          {lands.length === 0 ? (
            <Text style={styles.emptyText}>No land selected yet. Draw one or more fields.</Text>
          ) : (
            lands.map((land, index) => (
              <View key={land.id} style={styles.landRow}>
                <Text style={styles.landName}>
                  Land {index + 1} · {formatAcres(land.areaAcres)}
                </Text>
                <Pressable onPress={() => removeLand(land.id)} hitSlop={8}>
                  <Text style={styles.deleteText}>Remove</Text>
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>

        <Pressable
          onPress={handleOk}
          disabled={isSaving}
          style={[styles.okButton, lands.length === 0 && styles.okButtonDisabled]}
          accessibilityRole="button"
          accessibilityLabel="OK"
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.okText}>OK</Text>
          )}
        </Pressable>
        <Pressable
          onPress={handleGpsOnly}
          disabled={isSaving}
          style={styles.gpsOnlyButton}
          accessibilityRole="button"
          accessibilityLabel="GPS only"
        >
          <Text style={styles.gpsOnlyText}>GPS only</Text>
        </Pressable>
        <Text style={styles.gpsOnlyHint}>No land to mark? GPS only saves your location.</Text>
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#111111',
  },
  map: {
    flex: 1,
  },
  topChrome: {
    position: 'absolute',
    left: 12,
    right: 12,
  },
  searchInput: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchList: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    marginTop: 4,
    maxHeight: 180,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchHit: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchHitText: {
    color: colors.text,
    fontSize: 14,
  },
  toolbar: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  toolButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  toolButtonActive: {
    backgroundColor: colors.primaryDark,
  },
  clearButton: {
    backgroundColor: '#7A2E0E',
    flex: 0.7,
  },
  toolButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  hintText: {
    marginTop: spacing.sm,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  vertexDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  firstVertex: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  bottomCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  totalValue: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '700',
  },
  hectareText: {
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  landList: {
    maxHeight: 120,
    marginBottom: spacing.md,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  landRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  landName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    paddingRight: spacing.sm,
  },
  deleteText: {
    color: '#B45309',
    fontWeight: '700',
  },
  okButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okButtonDisabled: {
    opacity: 0.55,
  },
  okText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  gpsOnlyButton: {
    marginTop: spacing.sm,
    borderRadius: 12,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  gpsOnlyText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  gpsOnlyHint: {
    marginTop: 6,
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
});
