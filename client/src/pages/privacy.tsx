import { Link } from "wouter";
import { ArrowLeft, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

const sections = [
  {
    title: "Information We Collect",
    content: `We collect information you provide directly to us when you create an account, including your name, email address, and password. We also collect information about how you use our services, such as the content you create, searches you perform, and other actions on our platform.`,
  },
  {
    title: "How We Use Your Information",
    content: `We use the information we collect to provide, maintain, and improve our services, process transactions, send you technical notices and support messages, respond to your comments and questions, and send you information about products, services, and events offered by AstraGpt.`,
  },
  {
    title: "Information Sharing",
    content: `We do not share, sell, rent, or trade your personal information with third parties for their commercial purposes. We may share your information with third-party vendors and service providers that perform services on our behalf, such as payment processing and data analytics.`,
  },
  {
    title: "Data Security",
    content: `We take reasonable measures to help protect information about you from loss, theft, misuse, unauthorized access, disclosure, alteration, and destruction. Your password is stored using one-way hashing and is never stored in plaintext.`,
  },
  {
    title: "Cookies",
    content: `We use session cookies to keep you logged in and remember your preferences. These cookies are essential for the platform to function. We do not use tracking cookies or third-party advertising cookies.`,
  },
  {
    title: "Your Rights",
    content: `You have the right to access, update, or delete the personal information we hold about you. You can update your account information in your Settings page at any time. To request deletion of your account and data, contact us at privacy@astragpt.ai.`,
  },
  {
    title: "Children's Privacy",
    content: `Our services are not directed to children under 13. We do not knowingly collect personal information from children under 13. If we learn we have collected personal information from a child under 13, we will delete that information promptly.`,
  },
  {
    title: "Changes to This Policy",
    content: `We may update this privacy policy from time to time. We will notify you of any changes by posting the new privacy policy on this page and updating the effective date. Your continued use of the service after any change constitutes acceptance of the new terms.`,
  },
];

export default function PrivacyPage() {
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
        {/* Hero */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Privacy Policy</h1>
        </div>
        <p className="text-muted-foreground mb-8">
          Last updated: March 10, 2026 &nbsp;·&nbsp; Effective: March 10, 2026
        </p>
        <p className="text-muted-foreground leading-relaxed mb-10">
          At AstraGpt, we take your privacy seriously. This policy explains what information we collect, how we use it, and what choices you have. Please read this policy carefully before using our services.
        </p>

        {/* Sections */}
        <div className="space-y-8">
          {sections.map((section, i) => (
            <section key={i}>
              <h2 className="text-lg font-semibold text-foreground mb-2">{i + 1}. {section.title}</h2>
              <p className="text-muted-foreground leading-relaxed">{section.content}</p>
            </section>
          ))}
        </div>

        {/* Contact */}
        <div className="mt-12 p-6 rounded-xl bg-muted/50 border border-border">
          <h2 className="text-base font-semibold text-foreground mb-2">Contact Us</h2>
          <p className="text-sm text-muted-foreground">
            If you have questions about this Privacy Policy, please contact us at{" "}
            <a href="mailto:privacy@astragpt.ai" className="text-primary hover:underline">privacy@astragpt.ai</a>
          </p>
        </div>
      </div>
    </div>
  );
}
