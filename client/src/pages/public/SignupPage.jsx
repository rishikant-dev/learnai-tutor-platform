import { SignUp } from '@clerk/react';
import { PageTransition } from '../../components/ui/GlassUI';
import { clerkGlassAppearance } from './LoginPage';

export function SignupPage() {
  return (
    <PageTransition className="flex justify-center py-6">
      <SignUp
        routing="path"
        path="/signup"
        signInUrl="/login"
        forceRedirectUrl="/app/dashboard"
        appearance={clerkGlassAppearance}
      />
    </PageTransition>
  );
}
