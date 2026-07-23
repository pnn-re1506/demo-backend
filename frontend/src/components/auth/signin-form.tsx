import { AuthPanel } from "./auth-panel";

export function SigninForm({ className, ...props }: React.ComponentProps<"div">) {
  return <AuthPanel initialMode="signin" className={className} {...props} />;
}