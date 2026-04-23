import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';
import {
  LineChart,
  Menu,
  ArrowRight,
  LogOut,
  User,
  Settings,
  ChevronDown
} from 'lucide-react';

const navigationItems = [
  { title: 'DASHBOARD', href: '/dashboard' },
  { title: 'DATASETS', href: '/datasets' },
  { title: 'MODELS', href: '/models' },
  { title: 'REPORTS', href: '/reports' },
];

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isActive = (path) => location.pathname === path;

  // Get user initials for avatar
  const getInitials = () => {
    if (currentUser?.displayName) {
      return currentUser.displayName
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return currentUser?.email?.[0]?.toUpperCase() || 'U';
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/30 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="relative">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <LineChart className="h-4 w-4 text-white" />
              </div>
            </div>
            <span className="font-bold text-lg">
              <span className="text-gradient">Analytics</span>
              <span className="text-foreground">Pro</span>
            </span>
          </Link>

          {/* Desktop Navigation - Centered */}
          <nav className="hidden md:flex items-center space-x-8">
            {navigationItems.map((item) => (
              <Link
                key={item.title}
                to={item.href}
                className={`text-sm font-medium transition-colors duration-200 ${isActive(item.href)
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                {item.title}
              </Link>
            ))}
          </nav>

          {/* Right Side */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <>
                {/* Profile Dropdown */}
                <div className="relative hidden md:block" ref={dropdownRef}>
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="flex items-center gap-2 p-1.5 rounded-full hover:bg-accent/50 transition-colors"
                  >
                    {currentUser.photoURL ? (
                      <img
                        src={currentUser.photoURL}
                        alt="Profile"
                        className="w-8 h-8 rounded-full object-cover border-2 border-primary/30"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-sm font-medium">
                        {getInitials()}
                      </div>
                    )}
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown Menu */}
                  {showDropdown && (
                    <div className="absolute right-0 mt-2 w-56 bg-card rounded-xl border border-border/50 shadow-xl shadow-black/20 py-2 animate-in fade-in-0 zoom-in-95">
                      {/* User Info */}
                      <div className="px-4 py-3 border-b border-border/50">
                        <p className="font-medium text-foreground truncate">
                          {currentUser.displayName || 'User'}
                        </p>
                        <p className="text-sm text-muted-foreground truncate">
                          {currentUser.email}
                        </p>
                      </div>

                      {/* Menu Items */}
                      <div className="py-1">
                        <button
                          onClick={() => {
                            setShowDropdown(false);
                            navigate('/profile');
                          }}
                          className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-foreground hover:bg-accent/50 transition-colors"
                        >
                          <User className="h-4 w-4 text-muted-foreground" />
                          My Profile
                        </button>
                        <button
                          onClick={() => {
                            setShowDropdown(false);
                            navigate('/settings');
                          }}
                          className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-foreground hover:bg-accent/50 transition-colors"
                        >
                          <Settings className="h-4 w-4 text-muted-foreground" />
                          Settings
                        </button>
                      </div>

                      {/* Logout */}
                      <div className="border-t border-border/50 pt-1">
                        <button
                          onClick={() => {
                            setShowDropdown(false);
                            handleLogout();
                          }}
                          className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Mobile Menu */}
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="md:hidden">
                      <Menu className="h-5 w-5" />
                      <span className="sr-only">Toggle menu</span>
                    </Button>
                  </SheetTrigger>
                  <SheetContent className="bg-background border-border/50">
                    <div className="flex flex-col h-full">
                      {/* Mobile User Info */}
                      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/50">
                        {currentUser.photoURL ? (
                          <img
                            src={currentUser.photoURL}
                            alt="Profile"
                            className="w-10 h-10 rounded-full object-cover border-2 border-primary/30"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-medium">
                            {getInitials()}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-foreground">
                            {currentUser.displayName || 'User'}
                          </p>
                          <p className="text-xs text-muted-foreground truncate max-w-[150px]">
                            {currentUser.email}
                          </p>
                        </div>
                      </div>

                      {/* Mobile Navigation */}
                      <nav className="flex flex-col gap-1 flex-1">
                        {navigationItems.map((item) => (
                          <Link
                            key={item.title}
                            to={item.href}
                            className={`px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive(item.href)
                              ? 'bg-primary/10 text-primary'
                              : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                              }`}
                          >
                            {item.title}
                          </Link>
                        ))}
                      </nav>

                      {/* Mobile Logout */}
                      <div className="border-t border-border/50 pt-4">
                        <Button
                          onClick={handleLogout}
                          variant="ghost"
                          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign out
                        </Button>
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                    Login
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm" className="bg-gradient-to-r from-primary to-secondary hover:opacity-90">
                    Get Started <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
