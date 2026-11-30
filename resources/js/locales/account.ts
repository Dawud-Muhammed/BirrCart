import { securityAm } from './security';
import { usePage } from '@inertiajs/react';

const am: Record<string,string> = {
    ...securityAm,
    'Light':'ብሩህ', 'Dark':'ጨለማ', 'System':'የመሣሪያው ገጽታ',
    'Confirm password':'የይለፍ ቃል ያረጋግጡ','Confirm with passkey':'በመግቢያ ቁልፍ ያረጋግጡ','Password':'የይለፍ ቃል',
    'This is a secure area of the application. Please confirm your password before continuing.':'ለመቀጠል የይለፍ ቃልዎን ያረጋግጡ።',
    'Forgot password':'የይለፍ ቃል መልሶ ማግኘት','Email address':'የኢሜይል አድራሻ','Email password reset link':'የይለፍ ቃል ማደሻ አገናኝ ላክ','Or, return to':'ወይም ይመለሱ ወደ','log in':'መግቢያ',
    'Enter your email to receive a password reset link':'የይለፍ ቃል ማደሻ አገናኝ ለማግኘት ኢሜይልዎን ያስገቡ።','Log in':'ይግቡ','Forgot your password?':'የይለፍ ቃልዎን ረስተዋል?','Remember me':'አስታውሰኝ',
    "Don't have an account?":'መለያ የለዎትም?','Sign up':'ይመዝገቡ','Log in to your account':'ወደ መለያዎ ይግቡ','Enter your email and password below to log in':'ለመግባት ኢሜይልና የይለፍ ቃል ያስገቡ።',
    'Register':'ምዝገባ','Name':'ስም','Full name':'ሙሉ ስም','Create account':'መለያ ፍጠር','Already have an account?':'መለያ አለዎት?','Create an account':'መለያ ይፍጠሩ','Enter your details below to create your account':'መለያ ለመፍጠር መረጃዎን ያስገቡ።',
    'Reset password':'የይለፍ ቃል ያድሱ','Email':'ኢሜይል','Please enter your new password below':'አዲሱን የይለፍ ቃል ያስገቡ።','Recovery code':'የመልሶ ማግኛ ኮድ','Please confirm access to your account by entering one of your emergency recovery codes.':'ከመልሶ ማግኛ ኮዶችዎ አንዱን ያስገቡ።',
    'login using an authentication code':'በማረጋገጫ ኮድ ይግቡ','Authentication code':'የማረጋገጫ ኮድ','Enter the authentication code provided by your authenticator application.':'ከማረጋገጫ መተግበሪያዎ ያገኙትን ኮድ ያስገቡ።','login using a recovery code':'በመልሶ ማግኛ ኮድ ይግቡ','Two-factor authentication':'ባለሁለት ደረጃ ማረጋገጫ','Enter recovery code':'የመልሶ ማግኛ ኮድ ያስገቡ','Continue':'ይቀጥሉ','or you can':'ወይም',
    'Email verification':'ኢሜይል ማረጋገጫ','A new verification link has been sent to the email address you provided during registration.':'አዲስ የማረጋገጫ አገናኝ ሲመዘገቡ ወዳስገቡት ኢሜይል ተልኳል።','Resend verification email':'የማረጋገጫ ኢሜይል እንደገና ይላኩ','Log out':'ውጣ','Please verify your email address by clicking on the link we just emailed to you.':'ወደ ኢሜይልዎ የተላከውን አገናኝ በመክፈት አድራሻዎን ያረጋግጡ።',
    'Security settings':'የደህንነት ቅንብሮች','Profile settings':'የመገለጫ ቅንብሮች','Profile':'መገለጫ','Update your name and email address':'ስምዎንና ኢሜይልዎን ያዘምኑ።','Your email address is unverified.':'ኢሜይልዎ አልተረጋገጠም።','Click here to re-send the verification email.':'ማረጋገጫውን በድጋሚ ለመላክ ይጫኑ።','A new verification link has been sent to your email address.':'አዲስ ማረጋገጫ ወደ ኢሜይልዎ ተልኳል።','Save':'አስቀምጥ',
    'Update password':'የይለፍ ቃል ያዘምኑ','Ensure your account is using a long, random password to stay secure':'ረጅምና ለመገመት አስቸጋሪ የይለፍ ቃል ይጠቀሙ።','Current password':'ነባር የይለፍ ቃል','New password':'አዲስ የይለፍ ቃል','Appearance settings':'የገጽታ ቅንብሮች','Update the appearance settings for your account':'የመለያዎን ገጽታ ይምረጡ።','Settings':'ቅንብሮች','Security':'ደህንነት','Appearance':'ገጽታ','Manage your profile and account settings':'የመለያዎን ቅንብሮች ያስተዳድሩ።',
    'Sign out':'ውጣ','Account':'መለያ','Sign in with a passkey':'በመግቢያ ቁልፍ ይግቡ','Delete account':'መለያ ይዝጉ','Cancel':'ተው','Continue setup':'ቅንብሩን ይቀጥሉ','Enable 2FA':'የሁለት ደረጃ ማረጋገጫ ያብሩ','Disable 2FA':'የሁለት ደረጃ ማረጋገጫ ያጥፉ','Back':'ይመለሱ','Confirm':'ያረጋግጡ',
};
export function accountText(text: string, locale: unknown) {
    return locale === "am" ? (am[text] ?? text) : text;
}
export function useAccountText(){
    const {locale}=usePage().props;
    return (text="") => accountText(text, locale);
}
