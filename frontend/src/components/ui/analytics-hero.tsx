"use client";

import * as React from "react";
import {
    Activity,
    ArrowRight,
    BarChart3,
    Brain,
    Database,
    Sparkles,
    TrendingUp,
    Zap,
} from "lucide-react";
import { motion, useAnimation, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const labels = [
    { icon: Sparkles, label: "Predictive Analytics" },
    { icon: Brain, label: "Machine Learning" },
    { icon: Activity, label: "Real-time Insights" },
];

const features = [
    {
        icon: BarChart3,
        label: "Advanced Analytics",
        description: "Gain deeper insights from your data with our cutting-edge predictive models and visualization tools.",
    },
    {
        icon: Zap,
        label: "AutoML Training",
        description: "Train powerful ML models automatically. Linear, Logistic, Decision Trees, and Random Forest algorithms.",
    },
    {
        icon: TrendingUp,
        label: "Real-time Insights",
        description: "Make informed decisions faster with our real-time data processing and visualization capabilities.",
    },
];

interface AnalyticsHeroProps {
    isAuthenticated?: boolean;
    userName?: string;
}

export function AnalyticsHero({
    isAuthenticated = false,
    userName,
}: AnalyticsHeroProps) {
    const controls = useAnimation();
    const ref = React.useRef(null);
    const isInView = useInView(ref, { once: true, amount: 0.1 });

    React.useEffect(() => {
        if (isInView) {
            controls.start("visible");
        }
    }, [controls, isInView]);

    const titleWords = [
        "AI-POWERED",
        "DATA",
        "ANALYTICS",
        "PLATFORM",
    ];

    return (
        <div className="bg-background relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 grid-pattern opacity-50" />
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-radial from-primary/20 via-transparent to-transparent blur-3xl" />
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-radial from-accent/20 via-transparent to-transparent blur-3xl" />

            <div className="container mx-auto px-4 relative z-10">
                {/* Hero Section */}
                <main>
                    <section className="py-16 md:py-24">
                        <div className="flex flex-col items-center text-center">
                            {/* Animated Badge */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5 }}
                                className="mb-8"
                            >
                                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/30 bg-primary/5 text-sm text-primary">
                                    <Sparkles className="w-4 h-4" />
                                    Powered by Machine Learning
                                </span>
                            </motion.div>

                            {/* Hero Title */}
                            <motion.h1
                                initial={{ filter: "blur(10px)", opacity: 0, y: 50 }}
                                animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                                transition={{ duration: 0.6 }}
                                className="relative text-4xl font-bold sm:text-5xl md:text-6xl lg:text-7xl max-w-5xl mx-auto leading-tight"
                            >
                                {titleWords.map((text, index) => (
                                    <motion.span
                                        key={index}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            delay: index * 0.15,
                                            duration: 0.6
                                        }}
                                        className={`inline-block mx-2 md:mx-3 ${text === "AI-POWERED" || text === "ANALYTICS"
                                            ? "text-gradient"
                                            : "text-foreground"
                                            }`}
                                    >
                                        {text}
                                    </motion.span>
                                ))}
                            </motion.h1>

                            {/* Subtitle */}
                            <motion.p
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.8, duration: 0.6 }}
                                className="mx-auto mt-8 max-w-2xl text-lg md:text-xl text-muted-foreground leading-relaxed"
                            >
                                Upload datasets, preprocess data, perform exploratory analysis, train ML models,
                                and generate actionable insights — all in one powerful platform.
                            </motion.p>

                            {/* Feature Labels */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 1.2, duration: 0.6 }}
                                className="mt-12 flex flex-wrap justify-center gap-4 md:gap-8"
                            >
                                {labels.map((feature, index) => (
                                    <motion.div
                                        key={feature.label}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            delay: 1.2 + (index * 0.15),
                                            duration: 0.6,
                                            type: "spring",
                                            stiffness: 100,
                                            damping: 10
                                        }}
                                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-card border border-border/50 hover:border-primary/30 transition-colors"
                                    >
                                        <feature.icon className="h-5 w-5 text-primary" />
                                        <span className="text-sm font-medium text-foreground">{feature.label}</span>
                                    </motion.div>
                                ))}
                            </motion.div>

                            {/* CTA Buttons */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    delay: 1.6,
                                    duration: 0.6,
                                    type: "spring",
                                    stiffness: 100,
                                    damping: 10
                                }}
                                className="mt-12 flex flex-col sm:flex-row items-center gap-4"
                            >
                                {isAuthenticated ? (
                                    <Link to="/dashboard">
                                        <Button
                                            size="lg"
                                            className="px-8 bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
                                        >
                                            Go to Dashboard <ArrowRight className="ml-2 w-4 h-4" />
                                        </Button>
                                    </Link>
                                ) : (
                                    <>
                                        <Link to="/signup">
                                            <Button
                                                size="lg"
                                                className="px-8 bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
                                            >
                                                Get Started Free <ArrowRight className="ml-2 w-4 h-4" />
                                            </Button>
                                        </Link>
                                        <Link to="/login">
                                            <Button
                                                size="lg"
                                                variant="outline"
                                                className="px-8 border-primary/30 hover:bg-primary/5"
                                            >
                                                <Database className="mr-2 w-4 h-4" />
                                                View Demo
                                            </Button>
                                        </Link>
                                    </>
                                )}
                            </motion.div>
                        </div>
                    </section>

                    {/* Features Section */}
                    <section className="py-20" ref={ref}>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                delay: 2.0,
                                duration: 0.6,
                            }}
                            className="text-center mb-16"
                        >
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">
                                Unlock the Power of <span className="text-gradient">AI Analytics</span>
                            </h2>
                            <p className="text-muted-foreground max-w-2xl mx-auto">
                                Everything you need to transform raw data into actionable business intelligence
                            </p>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 2.2, duration: 0.6 }}
                            className="grid md:grid-cols-3 max-w-6xl mx-auto gap-6"
                        >
                            {features.map((feature, index) => (
                                <motion.div
                                    key={feature.label}
                                    initial={{ opacity: 0, y: 50 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                        delay: 2.2 + (index * 0.2),
                                        duration: 0.6,
                                        type: "spring",
                                        stiffness: 100,
                                        damping: 10
                                    }}
                                    className="group relative flex flex-col items-center text-center p-8 bg-card rounded-2xl border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
                                >
                                    {/* Gradient glow on hover */}
                                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity" />

                                    <div className="relative mb-6 rounded-2xl bg-gradient-to-br from-primary/10 to-secondary/10 p-4 group-hover:scale-110 transition-transform duration-300">
                                        <feature.icon className="h-8 w-8 text-primary" />
                                    </div>
                                    <h3 className="relative mb-3 text-xl font-semibold text-foreground">
                                        {feature.label}
                                    </h3>
                                    <p className="relative text-muted-foreground text-sm leading-relaxed">
                                        {feature.description}
                                    </p>
                                </motion.div>
                            ))}
                        </motion.div>
                    </section>

                    {/* Stats Section */}
                    <section className="py-20 border-t border-border/50">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 2.8, duration: 0.6 }}
                            className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto text-center"
                        >
                            {[
                                { value: "100K+", label: "Max Rows" },
                                { value: "50MB", label: "Max File Size" },
                                { value: "4+", label: "ML Algorithms" },
                                { value: "Free", label: "To Start" },
                            ].map((stat, index) => (
                                <motion.div
                                    key={stat.label}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 2.8 + (index * 0.1), duration: 0.4 }}
                                >
                                    <p className="text-3xl md:text-4xl font-bold text-gradient mb-2">{stat.value}</p>
                                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                                </motion.div>
                            ))}
                        </motion.div>
                    </section>
                </main>
            </div>
        </div>
    );
}

export default AnalyticsHero;
