import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/logo.svg";
import cover from "@/assets/login-cover.jpg";
import { LoginForm } from "@/components/Forms/LoginForm";
import { useAuth } from "@/contexts/auth.context";
import { APP_VERSION } from "@/shared/constants/app-version";

export default function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  if (isLoading || isAuthenticated) {
    return null;
  }

  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="flex flex-col px-6 py-8 sm:px-10 lg:px-14">
        <div className="flex flex-1 items-center py-10">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-10 flex items-center gap-3">
              <img src={logo} alt="" className="size-12 object-contain" />
              <span className="text-2xl font-semibold tracking-tight text-secondary">
                ProSaúde
              </span>
            </div>

            <div className="mb-8">
              <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                Acesse sua conta
              </h1>
              <p className="mt-2 text-base text-muted-foreground">
                Informe seu e-mail e senha para entrar no painel.
              </p>
            </div>

            <LoginForm />
          </div>
        </div>

        <footer className="flex items-center justify-between text-xs text-muted-foreground">
          <span>ProSaúde · Painel administrativo</span>
          <span className="tabular-nums">Versão {APP_VERSION}</span>
        </footer>
      </section>

      <section className="relative hidden p-3 lg:block">
        <div className="relative h-full overflow-hidden rounded-2xl">
          <img
            src={cover}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-secondary/95 via-secondary/60 to-secondary/20" />

          <div className="relative flex h-full flex-col justify-end p-10 text-white">
            <h2 className="max-w-md text-2xl font-semibold leading-snug text-balance">
              Saúde ocupacional organizada, do exame ao financeiro.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
              Empresas, funcionários, ASOs, exames e contas em um só lugar.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
