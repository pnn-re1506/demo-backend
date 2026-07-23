import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "../ui/label";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuthStore } from "@/stores/useAuthStore";
import { useNavigate, useSearchParams } from "react-router";
import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";

// ── Schemas ──────────────────────────────────────────────
const signInSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters long"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});

const signUpSchema = z.object({
  firstname: z.string().min(1, "First name is required"),
  lastname: z.string().min(1, "Last name is required"),
  username: z.string().min(3, "Username must be at least 3 characters long"),
  email: z.email("Email is invalid"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});

type SignInFormValues = z.infer<typeof signInSchema>;
type SignUpFormValues = z.infer<typeof signUpSchema>;

// ── Google SVG icon (shared) ─────────────────────────────
function GoogleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="m6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

// ── Main component ───────────────────────────────────────
interface AuthPanelProps extends React.ComponentProps<"div"> {
  initialMode?: "signin" | "signup";
}

export function AuthPanel({ initialMode = "signin", className, ...props }: AuthPanelProps) {
  const [isSignup, setIsSignup] = useState(initialMode === "signup");

  const { signIn, signUp, signInWithGoogle } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ── Sign-in form ────────────────────────────────────
  const [loginError, setLoginError] = useState<string | null>(null);
  const toastShown = useRef(false);

  const signInForm = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      username: localStorage.getItem("lastUsername") || "",
    },
  });

  const signUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
  });

  // Show error/success toast based on search params
  useEffect(() => {
    if (toastShown.current) return;

    const error = searchParams.get("error");
    const message = searchParams.get("message");

    if (error || message) {
      toastShown.current = true;

      if (error) {
        const messages: Record<string, string> = {
          access_denied: "Google sign-in was cancelled.",
          csrf_failed: "Security validation failed. Please try again.",
          server_error: "Something went wrong. Please try again.",
        };
        toast.error(messages[error] || `Sign-in error: ${error}`);
      }

      if (message === "password_reset") {
        toast.success("Password updated. Please sign in.");
      }

      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [searchParams]);

  // ── Handlers ────────────────────────────────────────
  const onSignIn = async (data: SignInFormValues) => {
    try {
      setLoginError(null);
      await signIn(data.username, data.password);
      navigate("/");
    } catch {
      setLoginError("Username or password is incorrect");
    }
  };

  const onSignUp = async (data: SignUpFormValues) => {
    const { firstname, lastname, username, email, password } = data;
    await signUp(username, password, email, firstname, lastname);
    // Switch to sign-in after successful registration
    toggle();
  };

  const handleInputChange = () => {
    if (loginError) setLoginError(null);
  };

  const passwordRegister = signInForm.register("password", { onChange: handleInputChange });
  const usernameRegister = signInForm.register("username", {
    onChange: (e) => {
      handleInputChange();
      localStorage.setItem("lastUsername", e.target.value);
    },
  });

  const formPanelRef = useRef<HTMLDivElement>(null);

  const toggle = () => {
    // Reset scroll position of both form contents to top
    formPanelRef.current
      ?.querySelectorAll(".auth-form-content")
      .forEach((el) => (el.scrollTop = 0));

    setIsSignup((prev) => {
      const next = !prev;
      window.history.replaceState(null, "", next ? "/signup" : "/signin");
      return next;
    });
  };

  // ── Render ──────────────────────────────────────────
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0 border-border md:h-[calc(100vh-8rem)] md:max-h-[700px] md:min-h-[500px]">
        <CardContent
          className={cn("auth-panels-wrapper p-0 h-full", isSignup && "is-signup")}
        >
          {/* ── Form panel ─────────────────────────── */}
          <div ref={formPanelRef} className="auth-panel form-panel">
            {/* Sign In content */}
            <form
              className={cn("auth-form-content", !isSignup && "auth-form-active")}
              onSubmit={signInForm.handleSubmit(onSignIn)}
              {...(!isSignup ? {} : { inert: "" as unknown as boolean })}
            >
              <div className="flex flex-col gap-6 my-auto p-6 md:p-8">
                <div className="flex flex-col items-center text-center gap-2">
                  <a href="/" className="mx-auto block w-fit text-center">
                    <img src="/logo.svg" alt="logo" />
                  </a>
                  <h1 className="text-2xl font-bold">Sign in to your Chatify account</h1>
                  <p className="text-muted-foreground text-balance">
                    Welcome back to Chatify! Sign in to continue your conversations
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <Label htmlFor="signin-username" className="block text-sm">Username</Label>
                  <Input type="text" id="signin-username" placeholder="user1" {...usernameRegister} />
                  {signInForm.formState.errors.username && (
                    <p className="text-destructive text-sm">{signInForm.formState.errors.username.message}</p>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <Label htmlFor="signin-password" className="block text-sm">Password</Label>
                  <PasswordInput
                    id="signin-password"
                    className={loginError ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30" : ""}
                    {...passwordRegister}
                  />
                  {signInForm.formState.errors.password && (
                    <p className="text-destructive text-sm">{signInForm.formState.errors.password.message}</p>
                  )}
                  {loginError && <p className="text-red-500 text-sm">{loginError}</p>}
                  <a
                    href="/forgot-password"
                    className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors w-fit"
                  >
                    Forgot Password?
                  </a>
                </div>

                <Button type="submit" className="w-full" disabled={signInForm.formState.isSubmitting}>
                  Sign in
                </Button>

                <div className="relative flex items-center gap-4">
                  <div className="flex-1 border-t border-border" />
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">or continue with</span>
                  <div className="flex-1 border-t border-border" />
                </div>

                <Button type="button" variant="outline" className="w-full gap-2" onClick={signInWithGoogle}>
                  <GoogleIcon />
                  Sign in with Google
                </Button>

                <div className="text-center text-sm">
                  Don&apos;t have an account?{" "}
                  <button type="button" onClick={toggle} className="underline underline-offset-4 hover:text-primary transition-colors">
                    Sign up
                  </button>
                </div>
              </div>
            </form>

            {/* Sign Up content */}
            <form
              className={cn("auth-form-content", isSignup && "auth-form-active")}
              onSubmit={signUpForm.handleSubmit(onSignUp)}
              {...(isSignup ? {} : { inert: "" as unknown as boolean })}
            >
              <div className="flex flex-col gap-6 my-auto p-6 md:p-8">
                <div className="flex flex-col items-center text-center gap-2">
                  <a href="/" className="mx-auto block w-fit text-center">
                    <img src="/logo.svg" alt="logo" />
                  </a>
                  <h1 className="text-2xl font-bold">Create Chatify account</h1>
                  <p className="text-muted-foreground text-balance">
                    Welcome to Chatify! Sign up to get started!
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="signup-lastname" className="block text-sm">Last name</Label>
                    <Input type="text" id="signup-lastname" {...signUpForm.register("lastname")} />
                    {signUpForm.formState.errors.lastname && (
                      <p className="text-destructive text-sm">{signUpForm.formState.errors.lastname.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-firstname" className="block text-sm">First name</Label>
                    <Input type="text" id="signup-firstname" {...signUpForm.register("firstname")} />
                    {signUpForm.formState.errors.firstname && (
                      <p className="text-destructive text-sm">{signUpForm.formState.errors.firstname.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <Label htmlFor="signup-username" className="block text-sm">Username</Label>
                  <Input type="text" id="signup-username" placeholder="user1" {...signUpForm.register("username")} />
                  {signUpForm.formState.errors.username && (
                    <p className="text-destructive text-sm">{signUpForm.formState.errors.username.message}</p>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <Label htmlFor="signup-email" className="block text-sm">Email</Label>
                  <Input type="email" id="signup-email" placeholder="user1@gmail.com" {...signUpForm.register("email")} />
                  {signUpForm.formState.errors.email && (
                    <p className="text-destructive text-sm">{signUpForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <Label htmlFor="signup-password" className="block text-sm">Password</Label>
                  <PasswordInput id="signup-password" {...signUpForm.register("password")} />
                  {signUpForm.formState.errors.password && (
                    <p className="text-destructive text-sm">{signUpForm.formState.errors.password.message}</p>
                  )}
                </div>

                <Button type="submit" className="w-full" disabled={signUpForm.formState.isSubmitting}>
                  Create account
                </Button>

                <div className="relative flex items-center gap-4">
                  <div className="flex-1 border-t border-border" />
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">or continue with</span>
                  <div className="flex-1 border-t border-border" />
                </div>

                <Button type="button" variant="outline" className="w-full gap-2" onClick={signInWithGoogle}>
                  <GoogleIcon />
                  Sign up with Google
                </Button>

                <div className="text-center text-sm">
                  Already have an account?{" "}
                  <button type="button" onClick={toggle} className="underline underline-offset-4 hover:text-primary transition-colors">
                    Sign in
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* ── Illustration panel ─────────────────── */}
          <div className="auth-panel illustration-panel bg-muted">
            <div className="relative w-full h-full flex items-center justify-center p-6 lg:p-8">
              <img
                src="/signinup1.png"
                alt="Sign in illustration"
                className={cn(
                  "auth-illustration w-full h-full object-contain drop-shadow-sm",
                  !isSignup && "auth-illustration-active"
                )}
              />
              <img
                src="/signinup.png"
                alt="Sign up illustration"
                className={cn(
                  "auth-illustration w-full h-full object-contain drop-shadow-sm",
                  isSignup && "auth-illustration-active"
                )}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="text-xs text-balance px-6 text-center *:[a]:hover:text-primary text-muted-foreground *:[a]:underline *:[a]:underline-offset-4">
        By continuing, you agree to our <a href="/terms">Terms of Service</a> and{" "}
        <a href="/privacy">Privacy Policy</a>.
      </div>
    </div>
    
  );
}
