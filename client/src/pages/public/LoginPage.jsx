import { SignIn } from '@clerk/react';
import { PageTransition } from '../../components/ui/GlassUI';

export const clerkGlassAppearance = {
  variables: {
    colorPrimary: '#ffffff',
    colorBackground: '#171a1c',
    colorText: '#fff8ed',
    colorTextSecondary: '#c5b9b8',
    colorInputBackground: '#100d10',
    colorInputText: '#fff8ed',
    borderRadius: '1rem',
  },
  elements: {
    card: 'bg-[#171a1c]/90 backdrop-blur-xl border border-white/20 shadow-2xl rounded-[24px]',
    headerTitle: 'text-[#fcfcfa] font-display font-medium',
    headerSubtitle: 'text-[#c5b9b8]',
    socialButtonsBlockButton: 'bg-white/5 border border-white/15 text-[#fff8ed] hover:bg-white/10',
    formFieldInput: 'bg-[#100d10] border border-white/18 text-[#fff8ed]',
    formButtonPrimary: 'bg-white text-[#10181e] hover:bg-[#e5f0f7] font-semibold rounded-full',
    footerActionLink: 'text-[#e1b3aa] hover:text-[#fa4f43]',
  },
};

export function LoginPage() {
  return (
    <PageTransition className="flex justify-center py-6">
      <SignIn
        routing="path"
        path="/login"
        signUpUrl="/signup"
        forceRedirectUrl="/app/dashboard"
        appearance={clerkGlassAppearance}
      />
    </PageTransition>
  );
}
