import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getUserStats } from '../services/api';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import {
  Database,
  Brain,
  FileText,
  ArrowRight,
  Sparkles,
  Upload,
  TrendingUp,
  BarChart3
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    datasets: 0,
    models: 0,
    reports: 0,
    accuracy: '0%'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await getUserStats();
      if (data && data.stats) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      label: 'Datasets',
      value: stats.datasets,
      icon: Database,
      color: 'from-blue-500 to-cyan-500',
      href: '/datasets'
    },
    {
      label: 'Models',
      value: stats.models,
      icon: Brain,
      color: 'from-purple-500 to-pink-500',
      href: '/models'
    },
    {
      label: 'Avg. Accuracy',
      value: stats.accuracy,
      icon: TrendingUp,
      color: 'from-green-500 to-emerald-500',
      href: '/models'
    },
    {
      label: 'Reports',
      value: stats.models > 0 ? stats.models : 0,
      icon: FileText,
      color: 'from-amber-500 to-orange-500',
      href: '/reports'
    },
  ];

  const quickActions = [
    { label: 'Upload Dataset', icon: Upload, href: '/datasets', description: 'Add new data for analysis' },
    { label: 'Train Model', icon: Brain, href: '/datasets', description: 'Create ML models with AutoML' },
    { label: 'Generate Report', icon: FileText, href: '/reports', description: 'Get AI-powered insights' },
    { label: 'View Analytics', icon: BarChart3, href: '/datasets', description: 'Explore your data' },
  ];

  // Skeleton Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-background relative">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Skeleton */}
          <div className="mb-8">
            <Skeleton className="h-10 w-80 mb-2" />
            <Skeleton className="h-5 w-64" />
          </div>

          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-card rounded-2xl border border-border/50 p-6">
                <div className="flex items-center justify-between mb-4">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="h-8 w-20 mb-1" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>

          {/* Quick Actions Skeleton */}
          <div className="mb-8">
            <Skeleton className="h-6 w-32 mb-4" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-card rounded-xl border border-border/50 p-5">
                  <Skeleton className="h-10 w-10 rounded-lg mb-3" />
                  <Skeleton className="h-5 w-28 mb-2" />
                  <Skeleton className="h-4 w-36" />
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Cards Skeleton */}
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-2xl border border-border/50 p-6">
                <div className="flex items-center gap-4 mb-4">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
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
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-radial from-secondary/10 via-transparent to-transparent blur-3xl" />

      <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">
            Welcome back, <span className="text-gradient">{currentUser?.displayName || 'User'}</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            Here's an overview of your analytics dashboard
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          {statCards.map((stat, index) => (
            <Link
              key={stat.label}
              to={stat.href}
              className="group bg-card rounded-2xl border border-border/50 p-6 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2.5 rounded-xl bg-gradient-to-br ${stat.color}`}>
                  <stat.icon className="h-5 w-5 text-white" />
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </div>
              <p className="text-3xl font-bold text-foreground">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
            </Link>
          ))}
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-8"
        >
          <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.label}
                to={action.href}
                className="group bg-card rounded-xl border border-border/50 p-5 hover:border-primary/30 transition-all duration-300"
              >
                <div className="p-2.5 rounded-lg bg-primary/10 w-fit mb-3 group-hover:bg-primary/20 transition-colors">
                  <action.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-medium text-foreground group-hover:text-primary transition-colors">
                  {action.label}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">{action.description}</p>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Navigation Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="grid md:grid-cols-3 gap-6"
        >
          {[
            {
              title: 'Datasets',
              icon: Database,
              description: 'Upload and manage your datasets. Support for CSV, Excel, and JSON formats.',
              href: '/datasets',
              color: 'from-blue-500 to-cyan-500'
            },
            {
              title: 'Models',
              icon: Brain,
              description: 'View trained models and their performance metrics. Compare algorithm results.',
              href: '/models',
              color: 'from-purple-500 to-pink-500'
            },
            {
              title: 'Reports',
              icon: FileText,
              description: 'Generate comprehensive analytical reports with AI-powered insights.',
              href: '/reports',
              color: 'from-amber-500 to-orange-500'
            },
          ].map((card) => (
            <Link
              key={card.title}
              to={card.href}
              className="group bg-card rounded-2xl border border-border/50 p-6 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${card.color}`}>
                  <card.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-foreground group-hover:text-primary transition-colors">
                  {card.title}
                </h3>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {card.description}
              </p>
              <div className="flex items-center gap-2 mt-4 text-primary font-medium">
                <span>Explore</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </motion.div>

        {/* Getting Started Banner */}
        {stats.datasets === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-8 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-2xl border border-primary/20 p-6"
          >
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/20">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Get Started with Analytics</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload your first dataset to begin exploring AI-powered analytics
                  </p>
                </div>
              </div>
              <Link to="/datasets">
                <Button className="bg-gradient-to-r from-primary to-secondary hover:opacity-90">
                  Upload Dataset <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
