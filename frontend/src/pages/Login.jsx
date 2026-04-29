import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShoppingCart, Shield, AlertCircle } from 'lucide-react';
import LogoDark from '../assets/brand/transparent-16-9-black.png';

const Login = () => {
  const { loginAsOwner, loginAsEmployee } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [showPinInput, setShowPinInput] = useState(false);

  const handleOwnerLogin = () => {
    const success = loginAsOwner(pin);
    if (!success) {
      setError('Incorrect PIN');
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <img src={LogoDark} alt="ZapOs" className="h-10 w-auto mx-auto mb-2" />
          <p className="text-xs text-muted-foreground uppercase tracking-widest">
            Chat With Your Business
          </p>
        </div>

        <div className="space-y-3">
          {/* Employee Login */}
          <Card
            className="bg-card cursor-pointer hover:bg-secondary/50 transition-all"
            onClick={loginAsEmployee}
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <ShoppingCart className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-sm">Sales Employee</p>
                <p className="text-xs text-muted-foreground">Access POS, Inventory & Dashboard</p>
              </div>
            </CardContent>
          </Card>

          {/* Owner Login */}
          <Card className="bg-card">
            <CardContent className="p-5">
              <div
                className="flex items-center gap-4 cursor-pointer"
                onClick={() => { setShowPinInput(!showPinInput); setError(''); setPin(''); }}
              >
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-sm">Store Owner</p>
                  <p className="text-xs text-muted-foreground">Full access — requires PIN</p>
                </div>
              </div>

              {showPinInput && (
                <div className="mt-4 space-y-3">
                  <Input
                    type="password"
                    placeholder="Enter PIN"
                    value={pin}
                    onChange={(e) => { setPin(e.target.value); setError(''); }}
                    onKeyDown={(e) => e.key === 'Enter' && handleOwnerLogin()}
                    maxLength={6}
                    className="text-center text-lg tracking-widest"
                    autoFocus
                  />
                  {error && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {error}
                    </p>
                  )}
                  <Button className="w-full" onClick={handleOwnerLogin} disabled={!pin}>
                    Unlock
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Login;