import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wrench, ShieldCheck, HardHat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/stores/auth';
import { loginMock } from '@/services/api';
import type { Role } from '@/types/domain';

const PROFILES: Array<{ role: Role; title: string; description: string; icon: React.ReactNode }> = [
  { role: 'admin', title: 'Admin', description: 'Acesso completo (financeiro, relatorios, usuarios).', icon: <ShieldCheck className="h-5 w-5" /> },
  { role: 'operacional', title: 'Operacional', description: 'Acesso restrito (OS, agenda, clientes, veiculos).', icon: <HardHat className="h-5 w-5" /> },
];

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [email, setEmail] = useState('roberto@oficinapro.com.br');
  const [profile, setProfile] = useState<Role>('admin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const session = await loginMock(email, profile);
      setSession(session);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid h-full w-full place-items-center bg-background p-4 industrial-grid">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500 text-white">
            <Wrench className="h-6 w-6" />
          </div>
          <CardTitle className="font-display text-2xl">OficinaPRO</CardTitle>
          <CardDescription>Gestao completa para sua oficina mecanica</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <p className="text-[11px] text-muted-foreground">Sugestoes: roberto@oficinapro.com.br (admin) ou camila@oficinapro.com.br (operacional)</p>
            </div>
            <div className="space-y-2">
              <Label>Selecione o perfil (RLS conceitual)</Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PROFILES.map((p) => {
                  const active = p.role === profile;
                  return (
                    <button
                      key={p.role}
                      type="button"
                      onClick={() => setProfile(p.role)}
                      className={`flex items-start gap-2 rounded-md border p-3 text-left text-sm transition-colors ${
                        active ? 'border-amber-500 bg-amber-500/10' : 'border-border hover:border-amber-500/40'
                      }`}
                    >
                      <div className={`mt-0.5 ${active ? 'text-amber-600' : 'text-muted-foreground'}`}>{p.icon}</div>
                      <div>
                        <div className="font-semibold">{p.title}</div>
                        <div className="text-xs text-muted-foreground">{p.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            {error ? <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div> : null}
            <Button type="submit" variant="accent" className="w-full" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Mock de autenticacao. Em producao use Supabase Auth.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
