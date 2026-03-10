import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ThemeProvider";
import { useUser } from "@/hooks/use-user";

// Public pages
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import PricingPage from "@/pages/pricing";
import PrivacyPage from "@/pages/privacy";
import TermsPage from "@/pages/terms";
import FaqPage from "@/pages/faq";
import RefundPage from "@/pages/refund";
import ContactPage from "@/pages/contact";
import FeedbackPage from "@/pages/feedback";
import ReportErrorPage from "@/pages/report-error";

// App pages (with sidebar)
import DashboardPage from "@/pages/dashboard";
import ChatPage from "@/pages/chat";
import TranscriptPage from "@/pages/transcript";
import WriterPage from "@/pages/writer";
import ImageGenPage from "@/pages/image-gen";
import NotesPage from "@/pages/notes";
import NoteDetailPage from "@/pages/note-detail";
import DocumentsPage from "@/pages/documents";
import FlashcardsPage from "@/pages/flashcards";
import QuizPage from "@/pages/quiz";
import MindMapPage from "@/pages/mindmap";
import PaymentPage from "@/pages/payment";
import SettingsPage from "@/pages/settings";
import AdminPage from "@/pages/admin/index";
import ThumbnailPage from "@/pages/thumbnail";
import AgentsPage from "@/pages/agents";

function Router() {
  const { user, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={HomePage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/pricing" component={PricingPage} />
      <Route path="/payment" component={PaymentPage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/faq" component={FaqPage} />
      <Route path="/refund" component={RefundPage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/feedback" component={FeedbackPage} />
      <Route path="/report-error" component={ReportErrorPage} />

      {/* App (sidebar) */}
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/chat" component={ChatPage} />
      <Route path="/tools/transcript" component={TranscriptPage} />
      <Route path="/tools/writer" component={WriterPage} />
      <Route path="/tools/image" component={ImageGenPage} />
      <Route path="/tools/thumbnail" component={ThumbnailPage} />
      <Route path="/tools/agents" component={AgentsPage} />
      <Route path="/notes" component={NotesPage} />
      <Route path="/notes/:id" component={NoteDetailPage} />
      <Route path="/documents" component={DocumentsPage} />
      <Route path="/flashcards" component={FlashcardsPage} />
      <Route path="/quiz" component={QuizPage} />
      <Route path="/mindmap" component={MindMapPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/admin" component={AdminPage} />
      <Route path="/admin/:tab" component={AdminPage} />

      {/* 404 */}
      <Route>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-foreground mb-2">404</h1>
            <p className="text-muted-foreground mb-4">Page not found</p>
            <a href="/" className="text-primary hover:underline">Go home</a>
          </div>
        </div>
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <Router />
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
