import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ShieldAlert, 
  Award, 
  BarChart3, 
  UploadCloud, 
  Sparkles, 
  HelpCircle, 
  Check, 
  UserCheck, 
  ArrowRight,
  Sun,
  Moon,
  Menu,
  X
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleTheme } from '../redux/slices/themeSlice';

export default function LandingPage() {
  const dispatch = useDispatch();
  const themeMode = useSelector((state) => state.theme.mode);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);

  const stats = [
    { value: '100K+', label: 'Exams Completed' },
    { value: '99.99%', label: 'Platform Uptime' },
    { value: '500+', label: 'Universities & Orgs' },
    { value: '10M+', label: 'Questions Managed' }
  ];

  const features = [
    {
      icon: <ShieldAlert className="w-6 h-6 text-brand-500" />,
      title: "Anti-Cheating Shield",
      desc: "Full-screen lockdown, browser tab-switching monitoring, and real-time activity warning logs."
    },
    {
      icon: <Award className="w-6 h-6 text-brand-500" />,
      title: "QR-Verified Certificates",
      desc: "Instant canvas-generated completion certificates equipped with fully verifiable secure QR codes."
    },
    {
      icon: <BarChart3 className="w-6 h-6 text-brand-500" />,
      title: "In-Depth Analytics",
      desc: "Pass percentage trends, average scores, subject-wise analytics, and completion rates dashboards."
    },
    {
      icon: <UploadCloud className="w-6 h-6 text-brand-500" />,
      title: "Bulk Imports & Shuffling",
      desc: "Upload question banks in seconds using CSV or Excel, with randomized questions and question shuffling."
    },
    {
      icon: <Sparkles className="w-6 h-6 text-brand-500" />,
      title: "Multiple Question Types",
      desc: "Supports MCQs, MSQs (Multiple Select), True/False, Fill in the blanks, and Short Answer formats."
    },
    {
      icon: <UserCheck className="w-6 h-6 text-brand-500" />,
      title: "Role-Based Dashboards",
      desc: "Tailored dashboards for Super Admins, Admins, Instructors (Teachers), and Students."
    }
  ];

  const testimonials = [
    {
      quote: "This examination portal revolutionized our university semester testing. Setting up tests is incredibly fast, and the anti-cheating logs are highly effective.",
      author: "Dr. Sarah Jenkins",
      role: "Dean of Computer Applications, NIT"
    },
    {
      quote: "The interface is beautiful and extremely easy to use. I took my exams without any lag, and the instant verified certificate is perfect for my LinkedIn profile.",
      author: "Rohan Sharma",
      role: "MCA final-year student"
    }
  ];

  const faqs = [
    {
      q: "How does the anti-cheating tab detection work?",
      a: "When a student starts an exam, the platform requests full-screen mode. If the student switches tabs, changes focus, or minimizes the window, the platform logs the event and displays warnings. If the warning limit is reached, the exam can auto-submit."
    },
    {
      q: "Can questions be imported in bulk?",
      a: "Yes! Instructors and administrators can download the sample spreadsheet, fill it with questions, and upload it via CSV or Excel to add hundreds of questions to the bank instantly."
    },
    {
      q: "How are certificates generated?",
      a: "Upon completing an exam, if the student's score meets the passing criteria, the platform renders a professional-grade certificate dynamically via HTML5 Canvas, complete with name, score, and a verifiable verification QR code."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-brand-500 selection:text-white transition-colors duration-200">
      
      {/* Header */}
      <header className="sticky top-0 z-50 glass shadow-sm transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
              <span className="font-extrabold text-lg">E</span>
            </div>
            <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-brand-600 to-indigo-500 bg-clip-text text-transparent dark:from-brand-400 dark:to-indigo-300">
              ExamCodex
            </span>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-brand-500 dark:hover:text-brand-400 transition-colors">Features</a>
            <a href="#stats" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-brand-500 dark:hover:text-brand-400 transition-colors">Stats</a>
            <a href="#testimonials" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-brand-500 dark:hover:text-brand-400 transition-colors">Testimonials</a>
            <a href="#faq" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-brand-500 dark:hover:text-brand-400 transition-colors">FAQ</a>
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <button 
              onClick={() => dispatch(toggleTheme())}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-all"
              aria-label="Toggle Theme"
            >
              {themeMode === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <Link 
              to="/login" 
              className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-brand-500 transition-colors"
            >
              Log in
            </Link>
            <Link 
              to="/register" 
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 rounded-lg shadow-md hover:shadow-brand-500/20 hover:-translate-y-0.5 transition-all"
            >
              Register
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-2">
            <button 
              onClick={() => dispatch(toggleTheme())}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {themeMode === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="md:hidden glass px-4 pt-2 pb-4 space-y-2 border-t border-slate-200 dark:border-slate-800"
          >
            <a 
              href="#features" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Features
            </a>
            <a 
              href="#stats" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Stats
            </a>
            <a 
              href="#testimonials" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Testimonials
            </a>
            <a 
              href="#faq" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              FAQ
            </a>
            <div className="pt-4 flex flex-col gap-2">
              <Link 
                to="/login" 
                className="w-full text-center py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                Log in
              </Link>
              <Link 
                to="/register" 
                className="w-full text-center py-2 text-sm font-semibold text-white bg-brand-600 rounded-lg"
              >
                Register
              </Link>
            </div>
          </motion.div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-28 md:pt-32 md:pb-40">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[300px] bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300 text-xs font-semibold tracking-wide uppercase border border-brand-200/40 dark:border-brand-800/40 mb-6"
          >
            <Sparkles className="w-3.5 h-3.5" /> Introducing SaaS-grade Examination Portal
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight mb-8 leading-tight max-w-5xl mx-auto"
          >
            The Ultimate{' '}
            <span className="bg-gradient-to-r from-brand-600 via-indigo-500 to-purple-600 bg-clip-text text-transparent dark:from-brand-400 dark:via-indigo-300 dark:to-purple-400">
              Assessment & Online Exam
            </span>{' '}
            Platform
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg sm:text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto mb-10 leading-relaxed font-light"
          >
            A high-performance, secure, and intuitive exam management solution built for universities, training centers, and corporate certification programs. Complete with anti-cheat detection, instant results, and QR verification.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
          >
            <Link 
              to="/register" 
              className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-white bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 rounded-xl shadow-lg shadow-brand-500/20 hover:-translate-y-0.5 hover:shadow-brand-500/30 transition-all flex items-center justify-center gap-2 group"
            >
              Get Started for Free <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link 
              to="/login" 
              className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl transition-all border border-slate-200/50 dark:border-slate-800/80 flex items-center justify-center"
            >
              Live Demo Access
            </Link>
          </motion.div>

          {/* Hero Mockup */}
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="relative mx-auto max-w-5xl rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-2xl p-2 bg-slate-100/50 dark:bg-slate-900/50 backdrop-blur-md"
          >
            <div className="rounded-xl overflow-hidden shadow-inner bg-slate-950 border border-slate-900">
              <div className="h-8 bg-slate-900/80 px-4 flex items-center gap-2 border-b border-slate-800/50">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                <div className="text-slate-500 text-[10px] ml-4 font-mono">https://examcodex.com/dashboard/student</div>
              </div>
              <div className="bg-slate-900 p-8 text-left min-h-[300px] text-slate-300 font-sans flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Final Semester Examination (MCA-601)</h3>
                  <p className="text-slate-400 text-xs mb-6">Subject: Advanced Software Engineering &middot; Time Left: 44m 12s</p>
                  
                  <div className="space-y-4 max-w-2xl">
                    <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
                      <span className="text-slate-500 text-[11px] uppercase tracking-wider block mb-1">Question 14 of 40</span>
                      <p className="text-sm font-medium text-white">Which of the following patterns is utilized to construct complex objects step by step?</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 bg-slate-800/80 rounded border border-brand-500/50 text-xs flex items-center gap-3 cursor-pointer text-white">
                        <div className="w-4 h-4 rounded-full bg-brand-500 flex items-center justify-center text-[10px] text-white font-bold">A</div>
                        Builder Pattern
                      </div>
                      <div className="p-3 bg-slate-800/20 hover:bg-slate-850 rounded border border-slate-700/50 text-xs flex items-center gap-3 cursor-pointer">
                        <div className="w-4 h-4 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[10px]">B</div>
                        Factory Pattern
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-800/80 pt-6 mt-8">
                  <div className="flex gap-2">
                    <span className="px-3 py-1 rounded bg-yellow-500/10 text-yellow-500 text-[11px] font-semibold border border-yellow-500/20">Marked for Review</span>
                    <span className="px-3 py-1 rounded bg-green-500/10 text-green-500 text-[11px] font-semibold border border-green-500/20">Saved (Auto)</span>
                  </div>
                  <span className="text-xs text-slate-500">Anti-cheat shield active &middot; Tab switches logged: 0</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Section */}
      <section id="features" className="py-24 bg-white dark:bg-slate-900 border-y border-slate-200/50 dark:border-slate-800/50 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
              Packed with Production-Grade Features
            </h2>
            <p className="text-slate-500 dark:text-slate-400 font-light">
              Designed to meet strict university requirements and commercial scalability guidelines.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feat, idx) => (
              <motion.div 
                key={idx}
                whileHover={{ y: -5 }}
                className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-850 shadow-sm transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-brand-500/10 dark:bg-brand-500/5 flex items-center justify-center mb-6">
                  {feat.icon}
                </div>
                <h3 className="text-lg font-bold mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-light leading-relaxed">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section id="stats" className="py-20 bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, idx) => (
              <div key={idx} className="text-center">
                <div className="text-4xl sm:text-5xl font-extrabold bg-gradient-to-r from-brand-600 to-indigo-500 bg-clip-text text-transparent dark:from-brand-400 dark:to-indigo-300 mb-2">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-24 bg-white dark:bg-slate-900 border-t border-slate-200/50 dark:border-slate-800/50 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">Trusted by Educators and Students</h2>
            <p className="text-slate-500 dark:text-slate-400 font-light">See what our pilot institutions and test takers are saying.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((test, idx) => (
              <div key={idx} className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50 flex flex-col justify-between">
                <p className="text-slate-600 dark:text-slate-350 italic mb-6 leading-relaxed">
                  "{test.quote}"
                </p>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">{test.author}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{test.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">Frequently Asked Questions</h2>
            <p className="text-slate-500 dark:text-slate-400 font-light">Have questions about integrations or security? We've got answers.</p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div 
                key={idx} 
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left font-medium text-slate-950 dark:text-white focus:outline-none"
                >
                  <span>{faq.q}</span>
                  <HelpCircle className={`w-5 h-5 text-slate-400 transition-transform ${activeFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {activeFaq === idx && (
                  <div className="px-6 pb-5 pt-1 text-slate-500 dark:text-slate-400 text-sm leading-relaxed border-t border-slate-100 dark:border-slate-800">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-24 overflow-hidden bg-brand-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-brand-850 via-brand-950 to-indigo-950 opacity-90" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-6">
            Ready to Redefine Online Examinations?
          </h2>
          <p className="text-brand-200 text-lg sm:text-xl font-light mb-10 max-w-3xl mx-auto leading-relaxed">
            Create an account today as a Student or explore the Admin and Instructor portals to manage full question banks and assessments.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              to="/register"
              className="w-full sm:w-auto px-8 py-4 text-base font-semibold bg-white text-brand-950 hover:bg-brand-50 rounded-xl transition-all shadow-xl"
            >
              Sign Up as Student
            </Link>
            <Link 
              to="/login"
              className="w-full sm:w-auto px-8 py-4 text-base font-semibold border border-white/20 hover:bg-white/10 rounded-xl transition-all"
            >
              Access Portal
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white">
              <span className="font-extrabold">E</span>
            </div>
            <span className="font-bold text-white tracking-tight">ExamCodex</span>
          </div>
          
          <div className="flex gap-6 text-sm">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#stats" className="hover:text-white transition-colors">Stats</a>
            <a href="#testimonials" className="hover:text-white transition-colors">Testimonials</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </div>

          <div className="text-xs font-mono">
            &copy; {new Date().getFullYear()} ExamCodex Portal. MCA Engineering Project / SaaS. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
