import { Link } from "wouter";
import { ArrowLeft, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

const sections = [
  {
    title: "Acceptance of Terms",
    content: `By accessing or using AstraGpt, you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not access or use the service. We reserve the right to update these terms at any time, and continued use of the service constitutes acceptance of updated terms.`,
  },
  {
    title: "Description of Service",
    content: `AstraGpt provides AI-powered tools for content creation, learning, and productivity, including YouTube transcript generation, document summarization, AI chat, notes management, flashcards, quizzes, mind maps, and image generation. The service is provided "as is" and we make no guarantees about uptime or accuracy of AI outputs.`,
  },
  {
    title: "User Accounts",
    content: `You must create an account to use most features of AstraGpt. You are responsible for maintaining the security of your account credentials and for all activities that occur under your account. You must be at least 13 years old to create an account. You agree to provide accurate and complete information when registering.`,
  },
  {
    title: "Acceptable Use",
    content: `You agree not to use AstraGpt to: (a) violate any laws or regulations; (b) infringe any intellectual property rights; (c) transmit harmful, offensive, or inappropriate content; (d) attempt to gain unauthorized access to any systems; (e) use the service for any commercial purpose without written permission; (f) spam, scrape, or abuse our APIs.`,
  },
  {
    title: "Payment and Subscriptions",
    content: `Paid subscriptions are billed in advance. Payments are processed via UPI and are non-refundable except as required by law. You may cancel your subscription at any time, and your access will continue until the end of the current billing period. We reserve the right to change prices with 30 days notice.`,
  },
  {
    title: "Intellectual Property",
    content: `AstraGpt and its original content, features, and functionality are owned by AstraGpt and are protected by copyright, trademark, and other intellectual property laws. Content you create using the service is owned by you, subject to our license to provide the service.`,
  },
  {
    title: "Limitation of Liability",
    content: `To the maximum extent permitted by law, AstraGpt shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the service. AI-generated content may contain errors — always review output before using it professionally.`,
  },
  {
    title: "Termination",
    content: `We may terminate or suspend your account at any time for violations of these terms, illegal activity, or for any other reason at our discretion. Upon termination, your right to use the service immediately ceases. All provisions that by their nature should survive termination shall survive.`,
  },
  {
    title: "Governing Law",
    content: `These terms shall be governed by and construed in accordance with the laws of India. Any disputes arising under these terms shall be subject to the exclusive jurisdiction of the courts located in India.`,
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card/50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/"><a className="flex items-center gap-1.5"><ArrowLeft className="w-4 h-4" />Back</a></Link>
          </Button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Terms of Service</h1>
        </div>
        <p className="text-muted-foreground mb-8">
          Last updated: March 10, 2026 &nbsp;·&nbsp; Effective: March 10, 2026
        </p>
        <p className="text-muted-foreground leading-relaxed mb-10">
          Please read these Terms of Service carefully before using AstraGpt. These terms form a legally binding agreement between you and AstraGpt.
        </p>

        <div className="space-y-8">
          {sections.map((section, i) => (
            <section key={i}>
              <h2 className="text-lg font-semibold text-foreground mb-2">{i + 1}. {section.title}</h2>
              <p className="text-muted-foreground leading-relaxed">{section.content}</p>
            </section>
          ))}
        </div>

        <div className="mt-12 p-6 rounded-xl bg-muted/50 border border-border">
          <h2 className="text-base font-semibold text-foreground mb-2">Questions?</h2>
          <p className="text-sm text-muted-foreground">
            If you have questions about these Terms, contact us at{" "}
            <a href="mailto:legal@astragpt.ai" className="text-primary hover:underline">legal@astragpt.ai</a>
          </p>
        </div>
      </div>
    </div>
  );
}
