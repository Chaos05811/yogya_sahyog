# Crops covered by the farm advisory models (Uttar Pradesh and Gujarat)

These notes are used by RAG to explain predictions. Typical values come from the prediction-model crop profile.

## Wheat (Rabi cereal)
- Typical season: Rabi
- Preferred temperature about 19 C, humidity about 62%, rainfall about 91 mm, pH about 6.7
- ICAR standard dose: N 120, P2O5 60, K2O 40 kg/ha
- Typical yield about 15.8 quintal/acre; MSP around 2125 INR/quintal
- Fits cool-season weather. Heat above about 28 C at grain filling reduces yield. Alkaline soils (pH above 7.5) may lock phosphorus.

## Barley (Rabi cereal)
- Typical season: Rabi
- Cooler crop than wheat: temperature about 18 C, rainfall about 83 mm, pH about 6.0
- ICAR: N 60, P2O5 30, K2O 20 kg/ha
- Lower input cost than wheat. Useful where water is limited in western UP and parts of Gujarat rabi.

## Oil seeds / mustard-type (Rabi oilseed)
- Typical season: Rabi
- Temperature about 25 C, rainfall about 103 mm, pH about 6.6
- ICAR: N 80, P2O5 40, K2O 40 kg/ha
- Higher market price than cereals. Avoid waterlogging. Sulphur matters for oilseeds.

## Tobacco (Rabi cash crop)
- Typical season: Rabi
- Temperature about 27 C, humidity about 70%, pH about 5.7 (slightly acidic)
- ICAR: N 80, P2O5 40, K2O 40 kg/ha
- Alkaline or saline soils reduce quality. Not a food-security crop; treat as high-cost cash crop.

## Cotton (Kharif cash crop)
- Typical season: Kharif
- Temperature about 29 C, rainfall about 122 mm, pH about 6.3
- ICAR: N 100, P2O5 50, K2O 50 kg/ha
- Needs warmth. Cool rabi weather is a poor fit. Watch pink bollworm and water stress in Gujarat.

## Maize (Kharif cereal)
- Typical season: Kharif
- Temperature about 27 C, humidity about 66%, rainfall about 129 mm
- ICAR: N 150, P2O5 75, K2O 60 kg/ha (heavy feeder)
- High nitrogen need. Waterlogging on clay/saline soils is a risk.

## Ground Nuts (Kharif oilseed)
- Typical season: Kharif
- Temperature about 28 C, rainfall about 109 mm, pH about 6.2
- ICAR: N 20, P2O5 40, K2O 40 kg/ha (legume, low N)
- Sandy-loam and good calcium help pod filling. Waterlogging is harmful.

## Pulses (Kharif pulse)
- Typical season: Kharif
- Temperature about 27 C, rainfall about 95 mm
- ICAR: N 20, P2O5 40, K2O 20 kg/ha (legume)
- Improves soil nitrogen. Sensitive to salinity and waterlogging.

## Millets (Kharif cereal)
- Typical season: Kharif
- Warmer and drier: temperature about 31 C, rainfall about 73 mm
- ICAR: N 60, P2O5 30, K2O 30 kg/ha
- Good choice under low rainfall or sandy soils.

## Sugarcane (Annual cash crop)
- Typical season: Annual
- Temperature about 28 C, humidity about 76%, rainfall about 212 mm
- ICAR: N 250, P2O5 115, K2O 115 kg/ha
- Highest water and fertilizer demand. Poor fit if groundwater is Critical or rainfall is short. Yield is in a much higher quintal/acre range than cereals.

## How to pick a crop from model scores
- Rank first by suitability score for the current location and weather.
- Medium or High suitability means weather and soil are closer to crop needs.
- Low suitability with reasons like rainfall_short, temp_hot, ph_alkaline, salinity_stress should be explained to the farmer, not ignored.
- Profit can be high for a poorly suited crop; do not recommend it as best agronomic choice.
