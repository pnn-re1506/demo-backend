import { AuthPanel } from "./auth-panel";

export function SignupForm({ className, ...props }: React.ComponentProps<"div">) {
  return <AuthPanel initialMode="signup" className={className} {...props} />;
}