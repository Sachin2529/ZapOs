import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Users, AlertCircle, Eye, EyeOff } from 'lucide-react';
import LogoDark from '../assets/brand/transparent-16-9-black.png';

const Login = () => {
  const { login, employeeLogin } = useAuth();
  const [mode, setMode] = useState('owner'); // 'owner' | 'employee'
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Owner/Admin login
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Employee login
  const [storeCode, setStoreCode] = useState('');
  const [pin, setPin] = useState('');

  const handleOwnerLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmployeeLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await employeeLogin(storeCode, pin);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Logo */}
        <div className="text-center">
          <img src={LogoDark} alt="ZapOs" className="h-10 w-auto mx-auto mb-2" />
          <p className="text-xs text-muted-foreground uppercase tracking-widest">
            Chat With Your Business
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-secondary rounded-xl">
          <Button
            variant={mode === 'owner' ? 'default' : 'ghost'}
            className="h-9 text-xs font-bold gap-2"
            onClick={() => { setMode('owner'); setError(''); }}
          >
            <Shield className="w-3.5 h-3.5" /> Owner / Admin
          </Button>
          <Button
            variant={mode === 'employee' ? 'default' : 'ghost'}
            className="h-9 text-xs font-bold gap-2"
            onClick={() => { setMode('employee'); setError(''); }}
          >
            <Users className="w-3.5 h-3.5" /> Employee
          </Button>
        </div>

        {/* Owner Login */}
        {mode === 'owner' && (
          <Card className="bg-card">
            <CardContent className="p-6">
              <form onSubmit={handleOwnerLogin} className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                    Username
                  </Label>
                  <Input
                    placeholder="Enter username"
                    value={username}
                    onChange={e => { setUsername(e.target.value); setError(''); }}
                    autoFocus
                    autoComplete="username"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter password"
                      value={password}
                      onChange={e => { setPassword(e.target.value); setError(''); }}
                      autoComplete="current-password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword
                        ? <EyeOff className="w-4 h-4" />
                        : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {error && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="w-full font-bold"
                  disabled={isLoading || !username || !password}
                >
                  {isLoading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Employee Login */}
        {mode === 'employee' && (
          <Card className="bg-card">
            <CardContent className="p-6">
              <form onSubmit={handleEmployeeLogin} className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                    Store Name
                  </Label>
                  <Input
                    placeholder="Enter your store name"
                    value={storeCode}
                    onChange={e => { setStoreCode(e.target.value); setError(''); }}
                    autoFocus
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                    Your PIN
                  </Label>
                  <Input
                    type="password"
                    placeholder="Enter PIN"
                    value={pin}
                    onChange={e => { setPin(e.target.value); setError(''); }}
                    maxLength={6}
                    className="text-center text-lg tracking-widest"
                  />
                </div>
                {error && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="w-full font-bold"
                  disabled={isLoading || !storeCode || !pin}
                >
                  {isLoading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <p className="text-center text-[10px] text-muted-foreground">
          ZapOs v1.0 • Powered by Anthropic Claude
        </p>
      </div>
    </div>
  );
};

export default Login;