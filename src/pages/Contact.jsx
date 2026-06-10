import { Mail, MessageSquare } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function Contact() {
  return (
    <div className="max-w-xl mx-auto space-y-6 pb-12">
      <div className="bg-black text-white rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-2">
          <MessageSquare className="w-8 h-8" />
          <h1 className="text-3xl font-black">Contact Us</h1>
        </div>
        <p className="text-slate-300 text-sm">Have a question, issue, or suggestion? We're here to help.</p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Email</div>
            <a
              href="mailto:manager@dealership.com"
              className="flex items-center gap-3 p-4 rounded-xl border hover:bg-slate-50 transition-colors group"
            >
              <Mail className="w-5 h-5 text-slate-500 group-hover:text-black transition-colors" />
              <span className="font-semibold text-slate-700 group-hover:text-black transition-colors">
                manager@dealership.com
              </span>
            </a>
          </div>

          <div className="text-slate-500 text-sm leading-relaxed">
            For technical issues, feature requests, or questions about your account, send us an email and we'll get back to you as soon as possible.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}