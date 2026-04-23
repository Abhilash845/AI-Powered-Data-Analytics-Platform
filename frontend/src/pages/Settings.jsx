import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
    Settings as SettingsIcon,
    User,
    Bell,
    Shield,
    Palette,
    Database,
    Trash2,
    Save,
    Check,
    Moon,
    Sun,
    Monitor
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Settings() {
    const { currentUser, updateUserProfile } = useAuth();
    const navigate = useNavigate();
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [theme, setTheme] = useState('dark');
    const [notifications, setNotifications] = useState({
        email: true,
        push: false,
        reports: true
    });
    const [displayName, setDisplayName] = useState(currentUser?.displayName || '');

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateUserProfile({ displayName });
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (error) {
            console.error('Error saving settings:', error);
        } finally {
            setSaving(false);
        }
    };

    const settingsSections = [
        {
            id: 'profile',
            title: 'Profile Settings',
            icon: User,
            description: 'Manage your personal information'
        },
        {
            id: 'notifications',
            title: 'Notifications',
            icon: Bell,
            description: 'Configure how you receive alerts'
        },
        {
            id: 'appearance',
            title: 'Appearance',
            icon: Palette,
            description: 'Customize the look and feel'
        },
        {
            id: 'data',
            title: 'Data & Privacy',
            icon: Database,
            description: 'Manage your data and privacy settings'
        }
    ];

    return (
        <div className="min-h-screen bg-background relative">
            <div className="absolute inset-0 grid-pattern opacity-30" />
            <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-gradient-radial from-secondary/10 via-transparent to-transparent blur-3xl" />

            <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="mb-8"
                >
                    <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                        <SettingsIcon className="h-8 w-8 text-primary" />
                        Settings
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        Manage your account settings and preferences
                    </p>
                </motion.div>

                <div className="space-y-6">
                    {/* Profile Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="bg-card rounded-2xl border border-border/50 p-6"
                    >
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-primary/10">
                                <User className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">Profile Settings</h2>
                                <p className="text-sm text-muted-foreground">Manage your personal information</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-foreground mb-2 block">Display Name</label>
                                <Input
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    placeholder="Your name"
                                    className="max-w-md bg-background/50"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-foreground mb-2 block">Email Address</label>
                                <Input
                                    value={currentUser?.email || ''}
                                    disabled
                                    className="max-w-md bg-muted/30 text-muted-foreground"
                                />
                                <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
                            </div>
                        </div>
                    </motion.div>

                    {/* Notifications Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="bg-card rounded-2xl border border-border/50 p-6"
                    >
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-amber-500/10">
                                <Bell className="h-5 w-5 text-amber-500" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
                                <p className="text-sm text-muted-foreground">Configure how you receive alerts</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {[
                                { key: 'email', label: 'Email Notifications', desc: 'Receive updates via email' },
                                { key: 'push', label: 'Push Notifications', desc: 'Browser push notifications' },
                                { key: 'reports', label: 'Report Completion', desc: 'Notify when reports are ready' }
                            ].map((item) => (
                                <div key={item.key} className="flex items-center justify-between p-4 rounded-xl bg-muted/20 border border-border/50">
                                    <div>
                                        <p className="font-medium text-foreground">{item.label}</p>
                                        <p className="text-sm text-muted-foreground">{item.desc}</p>
                                    </div>
                                    <button
                                        onClick={() => setNotifications(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                                        className={`w-12 h-6 rounded-full transition-colors ${notifications[item.key] ? 'bg-primary' : 'bg-muted'
                                            }`}
                                    >
                                        <div
                                            className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${notifications[item.key] ? 'translate-x-6' : 'translate-x-0.5'
                                                }`}
                                        />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Appearance Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="bg-card rounded-2xl border border-border/50 p-6"
                    >
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-purple-500/10">
                                <Palette className="h-5 w-5 text-purple-500" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">Appearance</h2>
                                <p className="text-sm text-muted-foreground">Customize the look and feel</p>
                            </div>
                        </div>

                        <div>
                            <label className="text-sm font-medium text-foreground mb-3 block">Theme</label>
                            <div className="flex gap-3">
                                {[
                                    { id: 'light', icon: Sun, label: 'Light' },
                                    { id: 'dark', icon: Moon, label: 'Dark' },
                                    { id: 'system', icon: Monitor, label: 'System' }
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => setTheme(t.id)}
                                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border transition-all ${theme === t.id
                                                ? 'bg-primary/10 border-primary text-primary'
                                                : 'bg-muted/20 border-border/50 text-muted-foreground hover:text-foreground'
                                            }`}
                                    >
                                        <t.icon className="h-4 w-4" />
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </motion.div>

                    {/* Data & Privacy Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.4 }}
                        className="bg-card rounded-2xl border border-border/50 p-6"
                    >
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-green-500/10">
                                <Shield className="h-5 w-5 text-green-500" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">Data & Privacy</h2>
                                <p className="text-sm text-muted-foreground">Manage your data and privacy settings</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-muted/20 border border-border/50">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-foreground">Export All Data</p>
                                        <p className="text-sm text-muted-foreground">Download all your datasets and models</p>
                                    </div>
                                    <Button variant="outline" size="sm">
                                        <Database className="h-4 w-4 mr-2" />
                                        Export
                                    </Button>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/20">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-destructive">Delete Account</p>
                                        <p className="text-sm text-muted-foreground">Permanently delete your account and data</p>
                                    </div>
                                    <Button variant="outline" size="sm" className="border-destructive/30 text-destructive hover:bg-destructive/10">
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Save Button */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.5 }}
                        className="flex justify-end"
                    >
                        <Button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                        >
                            {saved ? (
                                <>
                                    <Check className="h-4 w-4 mr-2" />
                                    Saved!
                                </>
                            ) : saving ? (
                                'Saving...'
                            ) : (
                                <>
                                    <Save className="h-4 w-4 mr-2" />
                                    Save Changes
                                </>
                            )}
                        </Button>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
