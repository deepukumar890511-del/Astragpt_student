import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Lock, Zap } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  feature?: string;
}

export default function LoginRequiredModal({ open, onClose, feature = "this feature" }: Props) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm" data-testid="modal-login-required">
        <DialogHeader>
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mx-auto mb-3">
            <Lock className="w-6 h-6 text-primary" />
          </div>
          <DialogTitle className="text-center text-xl">Login Required</DialogTitle>
          <DialogDescription className="text-center text-sm">
            You need to log in to use {feature}. It's free to join!
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 mt-2">
          <Button asChild className="w-full" onClick={onClose} data-testid="button-login-redirect">
            <Link href="/login">
              <Zap className="w-4 h-4 mr-2" />
              Login to Continue
            </Link>
          </Button>
          <Button variant="outline" asChild className="w-full" onClick={onClose}>
            <Link href="/register">Create Free Account</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
