import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import DashboardPage from "@/pages/dashboard";
import TranscriptPage from "@/pages/transcript";
import ChatPage from "@/pages/chat";
import PaymentPage from "@/pages/payment";
import PricingPage from "@/pages/pricing";
import ToolsPage from "@/pages/tools";
import AdminPage from "@/pages/admin/index";
import ToolGenericPage from "@/pages/tool-generic";

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/tools" component={ToolsPage} />
      <Route path="/tools/transcript" component={TranscriptPage} />
      <Route path="/tools/summarizer">
        {() => <ToolGenericPage tool="summarizer" />}
      </Route>
      <Route path="/tools/script">
        {() => <ToolGenericPage tool="script" />}
      </Route>
      <Route path="/tools/writer">
        {() => <ToolGenericPage tool="writer" />}
      </Route>
      <Route path="/tools/image">
        {() => <ToolGenericPage tool="image" />}
      </Route>
      <Route path="/chat" component={ChatPage} />
      <Route path="/payment" component={PaymentPage} />
      <Route path="/pricing" component={PricingPage} />
      <Route path="/admin" component={AdminPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
