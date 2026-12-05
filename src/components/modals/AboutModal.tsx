import { ExternalLink, Github, Instagram, Linkedin, Mail } from 'lucide-react';
import { ModalShell } from '../ModalShell';

interface AboutModalProps {
  onClose: () => void;
  onBack?: (() => void) | null;
}

const AUTHOR_LINKS = [
  {
    label: 'Email',
    subtitle: 'marcosenarillos@gmail.com',
    href: 'mailto:marcosenarillos@gmail.com',
    external: false,
    icon: Mail,
  },
  {
    label: 'Instagram',
    subtitle: 'instagram.com/marcoticsssss',
    href: 'https://www.instagram.com/marcoticsssss/',
    external: true,
    icon: Instagram,
  },
  {
    label: 'GitHub',
    subtitle: 'github.com/marcosenarillos',
    href: 'https://github.com/marcosenarillos',
    external: true,
    icon: Github,
  },
  {
    label: 'LinkedIn',
    subtitle: 'linkedin.com/in/marco-senarillos',
    href: 'https://www.linkedin.com/in/marco-senarillos/',
    external: true,
    icon: Linkedin,
  },
] as const;

export function AboutModal({ onClose, onBack }: AboutModalProps) {
  return (
    <ModalShell
      title="Who made this"
      labelledBy="about-modal-title"
      onClose={onClose}
      onBack={onBack}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flow-root">
          <div className="w-28 h-28 sm:w-32 sm:h-32 sm:float-right sm:ml-4 mb-3 sm:mb-2 rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800">
            <img
              src="/assets/aistudio/image_b307cc97.png"
              alt="Marco Senarillos"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-base font-bold text-[#0A2240] dark:text-slate-100">
              Marco Sebastian T. Senarillos
            </h1>
            <h3 className="text-xs text-[#0A2240] dark:text-slate-400">
              CS Student at Ateneo de Davao University
            </h3>
            <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed pt-1">
              Hey, I'm Marco. I made AdDUssistant because I was once a confused freshie like you, and kept wishing there was a place I could compute my QPI and organize all my academic work. Like most of my projects, I run it alone. I'm usually building something new, so follow along if you want to see what's next.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {AUTHOR_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noreferrer' : undefined}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 hover:border-[#003380] dark:hover:border-blue-500 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0A2240] dark:text-slate-100">
                      {link.label}
                    </div>
                    <div className="text-xs font-mono text-[#475569] dark:text-slate-400 truncate">
                      {link.subtitle}
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
              </a>
            );
          })}
        </div>

        <p className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
          AdDUssistant is a free independent student project. Not affiliated with or endorsed by Ateneo de Davao University.
        </p>
      </div>
    </ModalShell>
  );
}
