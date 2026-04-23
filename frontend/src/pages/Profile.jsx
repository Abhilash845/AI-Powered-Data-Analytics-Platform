import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { listUserDatasets, getUserModels, getUserStats, getUserProfile, updateUserProfile as apiUpdateProfile } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import { ActionModal } from '../components/ui/action-modal';
import {
    User,
    Mail,
    Calendar,
    Database,
    Brain,
    FileText,
    Trophy,
    TrendingUp,
    Shield,
    Camera,
    Pencil,
    Check,
    X,
    Sparkles,
    Activity,
    BarChart3,
    Clock,
    Zap,
    Share2
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Profile() {
    const { currentUser, updateUserProfile } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [saving, setSaving] = useState(false);
    const [stats, setStats] = useState({
        datasets: 0,
        models: 0,
        reports: 0,
        accuracy: '0%'
    });
    const [achievements, setAchievements] = useState([]);
    const [recentActivity, setRecentActivity] = useState([]);
    const [coverUrl, setCoverUrl] = useState('');

    // Modal State
    const [modal, setModal] = useState({
        open: false,
        type: 'success',
        title: '',
        description: ''
    });

    useEffect(() => {
        if (currentUser) {
            setDisplayName(currentUser.displayName || '');
            loadStats();
        }
    }, [currentUser]);

    const loadStats = async () => {
        try {
            const data = await getUserStats();
            setStats(data.stats);
            setAchievements(data.achievements);
            setRecentActivity(data.recent_activity);

            // Fetch extended profile data (coverUrl)
            try {
                const profileData = await getUserProfile();
                if (profileData.coverUrl) {
                    setCoverUrl(profileData.coverUrl);
                }
            } catch (e) {
                console.error("Error fetching profile details:", e);
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
        }
    };

    // Helper to map achievement IDs to Icons
    const getAchievementIcon = (id) => {
        switch (id) {
            case 'data_explorer': return Database;
            case 'ml_pioneer': return Brain;
            case 'insight_seeker': return FileText;
            case 'power_user': return Trophy;
            default: return Trophy;
        }
    };

    // Helper to map activity types to Icons
    const getActivityIcon = (type) => {
        switch (type) {
            case 'dataset': return Database;
            case 'model': return Brain;
            case 'report': return FileText;
            default: return Activity;
        }
    };

    const timeAgo = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp); // Expecting ISO string or timestamp
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        let interval = seconds / 31536000;
        if (interval > 1) return Math.floor(interval) + " years ago";
        interval = seconds / 2592000;
        if (interval > 1) return Math.floor(interval) + " months ago";
        interval = seconds / 86400;
        if (interval > 1) return Math.floor(interval) + " days ago";
        interval = seconds / 3600;
        if (interval > 1) return Math.floor(interval) + " hours ago";
        interval = seconds / 60;
        if (interval > 1) return Math.floor(interval) + " minutes ago";
        return Math.floor(seconds) + " seconds ago";
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateUserProfile({ displayName });
            setEditing(false);
        } catch (error) {
            console.error('Error updating profile:', error);
        } finally {
            setSaving(false);
        }
    };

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

    const getMemberSince = () => {
        if (currentUser?.metadata?.creationTime) {
            return new Date(currentUser.metadata.creationTime).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric'
            });
        }
        return 'Recently joined';
    };



    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href);
        setModal({
            open: true,
            type: 'success',
            title: 'Profile Shared',
            description: 'Your profile link has been copied to the clipboard.'
        });
    };

    const GRADIENTS = [
        "bg-gradient-to-r from-primary via-secondary to-accent",
        "bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600",
        "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500",
        "bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500",
        "bg-gradient-to-r from-rose-500 via-red-500 to-orange-500",
        "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500",
        "bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900"
    ];

    const handleEditCover = async () => {
        // Cycle through gradients for now
        // Find current index
        let currentIdx = GRADIENTS.indexOf(coverUrl);
        if (currentIdx === -1) currentIdx = 0;
        const nextIdx = (currentIdx + 1) % GRADIENTS.length;
        const newGradient = GRADIENTS[nextIdx];

        setCoverUrl(newGradient);
        try {
            await apiUpdateProfile({ coverUrl: newGradient });
        } catch (error) {
            console.error("Failed to update cover:", error);
        }
    };

    // Skeleton Loading
    if (loading) {
        return (
            <div className="min-h-screen bg-background relative">
                <div className="absolute inset-0 grid-pattern opacity-30" />
                <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Header Skeleton */}
                    <div className="bg-card rounded-2xl border border-border/50 overflow-hidden mb-8">
                        <div className="h-32 bg-gradient-to-r from-primary/20 to-secondary/20" />
                        <div className="px-6 pb-6">
                            <div className="flex flex-col md:flex-row md:items-end gap-4 -mt-12">
                                <Skeleton className="w-24 h-24 rounded-2xl" />
                                <div className="flex-1 pt-4 md:pt-0">
                                    <Skeleton className="h-8 w-48 mb-2" />
                                    <Skeleton className="h-5 w-64" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Stats Skeleton */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="bg-card rounded-xl border border-border/50 p-4">
                                <Skeleton className="h-8 w-16 mb-1" />
                                <Skeleton className="h-4 w-20" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background relative">
            {/* Background Pattern */}
            <div className="absolute inset-0 grid-pattern opacity-30" />
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-radial from-primary/10 via-transparent to-transparent blur-3xl" />

            <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Profile Header Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-card rounded-2xl border border-border/50 overflow-hidden mb-8"
                >
                    {/* Cover Banner */}
                    <div className={`h-32 md:h-40 relative group/banner transition-all duration-500 ${coverUrl || "bg-gradient-to-r from-primary via-secondary to-accent"}`}>
                        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />

                        {/* Banner Actions */}
                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover/banner:opacity-100 transition-opacity">
                            <Button onClick={handleShare} size="sm" variant="secondary" className="bg-background/20 hover:bg-background/40 border-0 text-white backdrop-blur-md">
                                <Share2 className="h-4 w-4 mr-2" />
                                Share
                            </Button>
                            <Button onClick={handleEditCover} size="sm" variant="secondary" className="bg-background/20 hover:bg-background/40 border-0 text-white backdrop-blur-md">
                                <Camera className="h-4 w-4 mr-2" />
                                Change Cover
                            </Button>
                        </div>
                    </div>

                    {/* Profile Info */}
                    <div className="px-6 pb-6">
                        <div className="flex flex-col md:flex-row md:items-end gap-4 -mt-12 md:-mt-16">
                            {/* Avatar */}
                            <div className="relative group">
                                {currentUser?.photoURL ? (
                                    <img
                                        src={currentUser.photoURL}
                                        alt="Profile"
                                        className="w-24 h-24 md:w-32 md:h-32 rounded-2xl object-cover border-4 border-background shadow-xl"
                                    />
                                ) : (
                                    <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-3xl md:text-4xl font-bold border-4 border-background shadow-xl">
                                        {getInitials()}
                                    </div>
                                )}
                                <button className="absolute bottom-2 right-2 p-2 rounded-lg bg-background/90 backdrop-blur-sm border border-border/50 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Camera className="h-4 w-4 text-foreground" />
                                </button>
                            </div>

                            {/* Name & Email */}
                            <div className="flex-1 pt-4 md:pt-0">
                                {editing ? (
                                    <div className="flex items-center gap-2 mb-2">
                                        <Input
                                            value={displayName}
                                            onChange={(e) => setDisplayName(e.target.value)}
                                            className="max-w-xs bg-background/50"
                                            placeholder="Your name"
                                        />
                                        <Button size="icon" variant="ghost" onClick={handleSave} disabled={saving}>
                                            <Check className="h-4 w-4 text-green-500" />
                                        </Button>
                                        <Button size="icon" variant="ghost" onClick={() => setEditing(false)}>
                                            <X className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 mb-2">
                                        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                                            {currentUser?.displayName || 'User'}
                                        </h1>
                                        <button
                                            onClick={() => setEditing(true)}
                                            className="p-1.5 rounded-lg hover:bg-accent/50 transition-colors"
                                        >
                                            <Pencil className="h-4 w-4 text-muted-foreground" />
                                        </button>
                                    </div>
                                )}
                                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-1.5">
                                        <Mail className="h-4 w-4" />
                                        {currentUser?.email}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Calendar className="h-4 w-4" />
                                        Member since {getMemberSince()}
                                    </span>
                                </div>
                            </div>

                            {/* Pro Badge */}
                            <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30">
                                <Sparkles className="h-4 w-4 text-amber-500" />
                                <span className="text-sm font-medium text-amber-500">Pro User</span>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Stats Grid */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
                >
                    {[
                        { label: 'Datasets', value: stats.datasets, icon: Database, color: 'from-blue-500 to-cyan-500' },
                        { label: 'Models', value: stats.models, icon: Brain, color: 'from-purple-500 to-pink-500' },
                        { label: 'Accuracy', value: stats.accuracy, icon: TrendingUp, color: 'from-green-500 to-emerald-500' },
                        { label: 'Reports', value: stats.reports, icon: FileText, color: 'from-amber-500 to-orange-500' },
                    ].map((stat, index) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2 + index * 0.1 }}
                            className="bg-card rounded-xl border border-border/50 p-4 hover:border-primary/30 transition-colors"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className={`p-2 rounded-lg bg-gradient-to-br ${stat.color}`}>
                                    <stat.icon className="h-4 w-4 text-white" />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                            <p className="text-sm text-muted-foreground">{stat.label}</p>
                        </motion.div>
                    ))}
                </motion.div>

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Achievements */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="bg-card rounded-2xl border border-border/50 p-6"
                    >
                        <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                            <Trophy className="h-5 w-5 text-amber-500" />
                            Achievements
                        </h2>
                        <div className="space-y-3">
                            {achievements.map((achievement, index) => {
                                const Icon = getAchievementIcon(achievement.id);
                                return (
                                    <div
                                        key={achievement.label}
                                        className={`flex items-center gap-4 p-3 rounded-xl border transition-all ${achievement.unlocked
                                            ? 'bg-primary/5 border-primary/20'
                                            : 'bg-muted/20 border-border/50 opacity-50'
                                            }`}
                                    >
                                        <div className={`p-2.5 rounded-xl ${achievement.unlocked
                                            ? 'bg-gradient-to-br from-primary to-secondary'
                                            : 'bg-muted'
                                            }`}>
                                            <Icon className={`h-5 w-5 ${achievement.unlocked ? 'text-white' : 'text-muted-foreground'
                                                }`} />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-medium text-foreground">{achievement.label}</p>
                                            <p className="text-sm text-muted-foreground">{achievement.description}</p>
                                        </div>
                                        {achievement.unlocked && (
                                            <Check className="h-5 w-5 text-green-500" />
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </motion.div>

                    {/* Recent Activity */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="bg-card rounded-2xl border border-border/50 p-6"
                    >
                        <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                            <Activity className="h-5 w-5 text-primary" />
                            Recent Activity
                        </h2>
                        <div className="space-y-4">
                            {stats.datasets === 0 && stats.models === 0 ? (
                                <div className="text-center py-8">
                                    <div className="p-4 rounded-2xl bg-muted/30 w-fit mx-auto mb-4">
                                        <Zap className="h-8 w-8 text-muted-foreground" />
                                    </div>
                                    <p className="text-muted-foreground">No activity yet</p>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Upload a dataset to get started
                                    </p>
                                </div>
                            ) : (
                                recentActivity.map((activity, index) => {
                                    const Icon = getActivityIcon(activity.type);
                                    return (
                                        <div
                                            key={index}
                                            className="flex items-center gap-4 p-3 rounded-xl hover:bg-muted/30 transition-colors"
                                        >
                                            <div className="p-2 rounded-lg bg-primary/10">
                                                <Icon className="h-4 w-4 text-primary" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex justify-between">
                                                    <p className="font-medium text-foreground">{activity.action}</p>
                                                    <p className="text-xs text-muted-foreground">{timeAgo(activity.time)}</p>
                                                </div>
                                                <p className="text-sm text-muted-foreground">{activity.name}</p>
                                            </div>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </motion.div>
                </div>

                {/* Account Settings */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="bg-card rounded-2xl border border-border/50 p-6 mt-8"
                >
                    <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <Shield className="h-5 w-5 text-primary" />
                        Account Settings
                    </h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-muted/20 border border-border/50">
                            <div className="flex items-center gap-3 mb-2">
                                <Mail className="h-5 w-5 text-muted-foreground" />
                                <span className="font-medium text-foreground">Email Address</span>
                            </div>
                            <p className="text-sm text-muted-foreground pl-8">{currentUser?.email}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-muted/20 border border-border/50">
                            <div className="flex items-center gap-3 mb-2">
                                <Shield className="h-5 w-5 text-muted-foreground" />
                                <span className="font-medium text-foreground">Account Status</span>
                            </div>
                            <p className="text-sm text-green-500 pl-8 flex items-center gap-1">
                                <Check className="h-3 w-3" />
                                Verified & Active
                            </p>
                        </div>
                    </div>
                </motion.div>
            </div>

            <ActionModal
                isOpen={modal.open}
                onClose={() => setModal({ ...modal, open: false })}
                type={modal.type}
                title={modal.title}
                description={modal.description}
                confirmText="OK"
            />
        </div>
    );
}
