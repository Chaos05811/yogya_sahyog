/**
 * Yogya Sahyog — Auth Screen Translations
 *
 * All user-facing strings for Login, Sign-Up and Forgot-Password screens,
 * keyed by language id (en | hi | gu).
 */

export type AuthLang = 'en' | 'hi' | 'gu';

export type AuthTranslations = {
  // ── Common ────────────────────────────────────────────────────────────────
  back: string;
  changeLanguage: string;
  mobileNumber: string;
  mobileHint: string;
  password: string;
  continue: string;
  orText: string;

  // ── Validation ────────────────────────────────────────────────────────────
  errorMobileRequired: string;
  errorMobileInvalid: string;
  errorPasswordRequired: string;
  errorPasswordShort: string;
  errorPasswordMismatch: string;
  errorNameRequired: string;
  errorStateRequired: string;
  errorDistrictRequired: string;
  errorTermsRequired: string;
  errorConfirmPasswordRequired: string;

  // ── Login ─────────────────────────────────────────────────────────────────
  loginHeading: string;
  loginDescription: string;
  loginButton: string;
  loginForgotPassword: string;
  loginNewUser: string;
  loginCreateAccount: string;
  loginSuccessTitle: string;
  loginSuccessMessage: string;

  // ── Sign Up ───────────────────────────────────────────────────────────────
  signupHeading: string;
  signupDescription: string;
  signupFullName: string;
  signupFullNameHint: string;
  signupState: string;
  signupDistrict: string;
  signupConfirmPassword: string;
  signupTerms: string;
  signupButton: string;
  signupAlreadyHave: string;
  signupLogin: string;
  signupSuccessTitle: string;
  signupSuccessMessage: string;

  // ── Forgot Password ───────────────────────────────────────────────────────
  forgotHeading: string;
  forgotDescription: string;
  forgotButton: string;
  forgotBackToLogin: string;
  forgotSuccessTitle: string;
  forgotSuccessMessage: string;
  forgotReturnLogin: string;
};

const translations: Record<AuthLang, AuthTranslations> = {
  en: {
    back: 'Back',
    changeLanguage: 'Language',
    mobileNumber: 'Mobile Number',
    mobileHint: 'Enter 10-digit number',
    password: 'Password',
    continue: 'Continue',
    orText: 'or',

    errorMobileRequired: 'Mobile number is required.',
    errorMobileInvalid: 'Please enter a valid 10-digit mobile number.',
    errorPasswordRequired: 'Password is required.',
    errorPasswordShort: 'Password must be at least 8 characters.',
    errorPasswordMismatch: 'Passwords do not match.',
    errorNameRequired: 'Full name is required.',
    errorStateRequired: 'Please select your state.',
    errorDistrictRequired: 'Please select your district.',
    errorTermsRequired: 'Please accept the Terms and Privacy Policy.',
    errorConfirmPasswordRequired: 'Please confirm your password.',

    loginHeading: 'Welcome back',
    loginDescription: 'Sign in to continue planning your farm.',
    loginButton: 'Login',
    loginForgotPassword: 'Forgot Password?',
    loginNewUser: 'New to Yogya Sahyog?',
    loginCreateAccount: 'Create Account',
    loginSuccessTitle: 'Login successful.',
    loginSuccessMessage:
      'The dashboard will be connected in the next development stage.',

    signupHeading: 'Create your account',
    signupDescription:
      'Start receiving guidance based on your farm and resources.',
    signupFullName: 'Full Name',
    signupFullNameHint: 'As per Aadhaar or bank record',
    signupState: 'State',
    signupDistrict: 'District',
    signupConfirmPassword: 'Confirm Password',
    signupTerms: 'I agree to the Terms of Use and Privacy Policy',
    signupButton: 'Create Account',
    signupAlreadyHave: 'Already have an account?',
    signupLogin: 'Login',
    signupSuccessTitle: 'Account created successfully',
    signupSuccessMessage: 'Returning to login…',

    forgotHeading: 'Forgot password?',
    forgotDescription: 'Enter your registered mobile number to continue.',
    forgotButton: 'Submit Request',
    forgotBackToLogin: 'Back to Login',
    forgotSuccessTitle: 'Password reset request submitted.',
    forgotSuccessMessage:
      'Verification will be connected when the authentication backend is developed.',
    forgotReturnLogin: 'Return to Login',
  },

  hi: {
    back: 'वापस',
    changeLanguage: 'भाषा',
    mobileNumber: 'मोबाइल नंबर',
    mobileHint: '10 अंकों का नंबर दर्ज करें',
    password: 'पासवर्ड',
    continue: 'जारी रखें',
    orText: 'या',

    errorMobileRequired: 'मोबाइल नंबर आवश्यक है।',
    errorMobileInvalid: 'कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें।',
    errorPasswordRequired: 'पासवर्ड आवश्यक है।',
    errorPasswordShort: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।',
    errorPasswordMismatch: 'पासवर्ड मेल नहीं खाते।',
    errorNameRequired: 'पूरा नाम आवश्यक है।',
    errorStateRequired: 'कृपया अपना राज्य चुनें।',
    errorDistrictRequired: 'कृपया अपना जिला चुनें।',
    errorTermsRequired: 'कृपया नियम एवं गोपनीयता नीति स्वीकार करें।',
    errorConfirmPasswordRequired: 'कृपया अपना पासवर्ड पुनः दर्ज करें।',

    loginHeading: 'वापस स्वागत है',
    loginDescription: 'अपनी खेती की योजना जारी रखने के लिए साइन इन करें।',
    loginButton: 'लॉग इन',
    loginForgotPassword: 'पासवर्ड भूल गए?',
    loginNewUser: 'योग्य सहयोग में नए हैं?',
    loginCreateAccount: 'खाता बनाएं',
    loginSuccessTitle: 'लॉग इन सफल।',
    loginSuccessMessage: 'डैशबोर्ड अगले विकास चरण में जोड़ा जाएगा।',

    signupHeading: 'अपना खाता बनाएं',
    signupDescription:
      'अपनी खेती और संसाधनों के आधार पर मार्गदर्शन प्राप्त करें।',
    signupFullName: 'पूरा नाम',
    signupFullNameHint: 'आधार या बैंक रिकॉर्ड के अनुसार',
    signupState: 'राज्य',
    signupDistrict: 'जिला',
    signupConfirmPassword: 'पासवर्ड की पुष्टि करें',
    signupTerms: 'मैं उपयोग की शर्तें और गोपनीयता नीति से सहमत हूं',
    signupButton: 'खाता बनाएं',
    signupAlreadyHave: 'पहले से खाता है?',
    signupLogin: 'लॉग इन',
    signupSuccessTitle: 'खाता सफलतापूर्वक बनाया गया',
    signupSuccessMessage: 'लॉग इन पर वापस जा रहे हैं…',

    forgotHeading: 'पासवर्ड भूल गए?',
    forgotDescription:
      'जारी रखने के लिए अपना पंजीकृत मोबाइल नंबर दर्ज करें।',
    forgotButton: 'अनुरोध भेजें',
    forgotBackToLogin: 'लॉग इन पर वापस जाएं',
    forgotSuccessTitle: 'पासवर्ड रीसेट अनुरोध सबमिट किया गया।',
    forgotSuccessMessage:
      'जब प्रमाणीकरण बैकएंड तैयार होगा, तब सत्यापन जोड़ा जाएगा।',
    forgotReturnLogin: 'लॉग इन पर वापस जाएं',
  },

  gu: {
    back: 'પાછળ',
    changeLanguage: 'ભાષા',
    mobileNumber: 'મોબાઇલ નંબર',
    mobileHint: '10 અંકનો નંબર દાખલ કરો',
    password: 'પાસવર્ડ',
    continue: 'આગળ ચાલુ રાખો',
    orText: 'અથવા',

    errorMobileRequired: 'મોબાઇલ નંબર જરૂરી છે.',
    errorMobileInvalid: 'કૃપા કરી 10 અંકનો માન્ય મોબાઇલ નંબર દાખલ કરો.',
    errorPasswordRequired: 'પાસવર્ડ જરૂરી છે.',
    errorPasswordShort: 'પાસવર્ડ ઓછામાં ઓછા 8 અક્ષરો ધરાવવો જોઈએ.',
    errorPasswordMismatch: 'પાસવર્ડ મળતા નથી.',
    errorNameRequired: 'પૂરું નામ જરૂરી છે.',
    errorStateRequired: 'કૃપા કરી તમારું રાજ્ય પસંદ કરો.',
    errorDistrictRequired: 'કૃપા કરી તમારો જિલ્લો પસંદ કરો.',
    errorTermsRequired: 'કૃપા કરી નિયમો અને ગોપનીયતા નીતિ સ્વીકારો.',
    errorConfirmPasswordRequired: 'કૃપા કરી તમારો પાસવર્ડ ફરી દાખલ કરો.',

    loginHeading: 'ફરી સ્વાગત છે',
    loginDescription: 'તમારી ખેતીની યોજના ચાલુ રાખવા સાઇન ઇન કરો.',
    loginButton: 'લૉગ ઇન',
    loginForgotPassword: 'પાસવર્ડ ભૂલી ગયા?',
    loginNewUser: 'યોગ્ય સહયોગ પર નવા છો?',
    loginCreateAccount: 'ખાતું બનાવો',
    loginSuccessTitle: 'લૉગ ઇન સફળ.',
    loginSuccessMessage: 'ડૅશબોર્ડ આગળના વિકાસ તબક્કે જોડવામાં આવશે.',

    signupHeading: 'તમારું ખાતું બનાવો',
    signupDescription: 'તમારી ખેતી અને સંસાધનો આધારે માર્ગદર્શન મેળવો.',
    signupFullName: 'પૂરું નામ',
    signupFullNameHint: 'આધાર અથવા બૅન્ક રેકૉર્ડ પ્રમાણે',
    signupState: 'રાજ્ય',
    signupDistrict: 'જિલ્લો',
    signupConfirmPassword: 'પાસવર્ડ ફરી દાખલ કરો',
    signupTerms: 'હું ઉપયોગ શરતો અને ગોપનીયતા નીતિ સ્વીકારું છું',
    signupButton: 'ખાતું બનાવો',
    signupAlreadyHave: 'પહેલેથી ખાતું છે?',
    signupLogin: 'લૉગ ઇન',
    signupSuccessTitle: 'ખાતું સફળતાપૂર્વક બનાવ્યું',
    signupSuccessMessage: 'લૉગ ઇન પર પાછા ફરો…',

    forgotHeading: 'પાસવર્ડ ભૂલ્યા?',
    forgotDescription: 'ચાલુ રાખવા તમારો નોંધાયેલ મોબાઇલ નંબર દાખલ કરો.',
    forgotButton: 'વિનંતી મોકલો',
    forgotBackToLogin: 'લૉગ ઇન પર પાછા ફરો',
    forgotSuccessTitle: 'પાસવર્ડ રીસૅટ વિનંતી સ્વીકૃત.',
    forgotSuccessMessage:
      'પ્રમાણીકરણ બૅકએન્ડ તૈયાર થયા બાદ ચકાસણી ઉમેરવામાં આવશે.',
    forgotReturnLogin: 'લૉગ ઇન પર પાછા ફરો',
  },
};

export function getTranslations(languageId: string): AuthTranslations {
  const id = languageId as AuthLang;
  return translations[id] ?? translations.en;
}

export default translations;
