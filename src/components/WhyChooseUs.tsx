import React, { useState } from 'react';

const SERVICES = [
  {
    iconClass: 'fa-solid fa-headset',
    title: 'Support 24/7',
    desc: 'Chat, call or WhatsApp — our dedicated concierge answers fast every day.',
  },
  {
    iconClass: 'fa-solid fa-wallet',
    title: 'Online Payment',
    desc: 'Seamless checkout via bKash, Nagad, Rocket, Cards & Cash on Delivery.',
  },
  {
    iconClass: 'fa-solid fa-shield-halved',
    title: 'Authentic Product',
    desc: '100% original merchandise backed by verifiable official brand warranty.',
  },
  {
    iconClass: 'fa-solid fa-truck-fast',
    title: 'Fast Delivery',
    desc: '24-hour express delivery inside Dhaka & reliable 64-district courier.',
  },
];

const STATS = [
  { number: '50,000', suffix: '+', label: 'Happy Customers' },
  { number: '12,500', suffix: '+', label: 'Orders Delivered' },
  { number: '150', suffix: '+', label: 'Official Brands' },
  { number: '4.9', suffix: '/5', label: 'Customer Rating' },
];

const FAQS = [
  {
    q: 'Is AmarMart a trusted online mall for fashion, tech & daily essentials in Bangladesh?',
    a: 'Yes. Every item on AmarMart — from Panjabi & Jamdani sarees to official smartphones, kitchen appliances, skincare, and Sundarbans honey — is 100% authentic with verifiable quality and brand warranty.',
  },
  {
    q: 'What are the delivery charges Inside and Outside Dhaka?',
    a: 'Inside Dhaka Metro delivery is ৳80 (delivered within 24 hours). Outside Dhaka courier delivery across all 64 districts is ৳130 (2–3 business days).',
  },
  {
    q: 'Can I pay via Cash on Delivery or bKash Send Money?',
    a: 'Yes! You can pay cash upon receiving your parcel anywhere in Bangladesh, or complete instant payment via bKash Send Money at checkout.',
  },
  {
    q: 'How do warranty, size exchange, and 7-day returns work?',
    a: 'Fashion items include a 7-day easy size exchange, and electronics carry official Bangladesh brand warranty plus 7-day replacement for manufacturing defects.',
  },
];

export const WhyChooseUs: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section id="why-choose-us" className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-10">
      {/* Header */}
      <div className="text-center space-y-2.5">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white text-balance">
          Why Choose <span className="text-[#BE185D] dark:text-[#F43F5E]">AmarMart</span>
        </h2>
        <p className="text-xs sm:text-sm text-[#52525B] dark:text-zinc-400 max-w-lg mx-auto leading-relaxed">
          Authentic products, trusted brands and real people behind every order across Bangladesh.
        </p>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9D174D] dark:text-[#F9A8D4] bg-[#FCE7F3] dark:bg-[#141417] border border-[#FCE7F3] dark:border-[#27272A] px-3.5 py-1.5 rounded-full">
          <i className="fa-solid fa-box-open text-xs" aria-hidden="true" />
          <span>Trusted since 2021 · Serving all 64 districts</span>
        </div>
      </div>

      {/* Our Services (4 Feature Cards) */}
      <div className="space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-widest text-center text-[#52525B] dark:text-zinc-400">
          Our Services
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICES.map((srv) => (
            <div
              key={srv.title}
              className="group bg-white dark:bg-[#141417] rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-6 flex flex-col items-start text-left gap-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:-translate-y-1 hover:border-pink-600/50 hover:shadow-[0_12px_28px_rgba(190,24,93,0.08)] dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.45)] transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-pink-50 text-[#BE185D] dark:bg-pink-950/40 dark:text-pink-400 group-hover:bg-[#a58b96] group-hover:text-[#BE185D] dark:group-hover:bg-[#917f86] dark:group-hover:text-white flex items-center justify-center transition-colors duration-300">
                <i className={`${srv.iconClass} text-lg`} aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold tracking-tight text-[#111111] dark:text-white">
                  {srv.title}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {srv.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Our Impact (4 Stats Banner) */}
      <div className="space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-widest text-center text-[#52525B] dark:text-zinc-400">
          Our Impact
        </h3>
        <div className="bg-[#0D0D0D] border border-zinc-800/90 rounded-2xl p-6 sm:p-8 shadow-[0_16px_40px_rgba(13,13,13,0.14)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
          <div className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800">
            {STATS.map((st, idx) => (
              <div
                key={st.label}
                className={`flex flex-col items-center text-center px-4 ${
                  idx === 0
                    ? 'pb-5 sm:pb-0 sm:py-1'
                    : idx === STATS.length - 1
                    ? 'pt-5 sm:pt-0 sm:py-1'
                    : 'py-5 sm:py-1'
                }`}
              >
                <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight tabular-nums">
                  {st.number}
                  <span className="text-[#F43F5E]">{st.suffix}</span>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mt-1.5">
                  {st.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Compact FAQ Accordion */}
      <div className="bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5 sm:p-7">
        <div className="mb-4">
          <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[#111111] dark:text-white">
            Frequently Asked <span className="text-[#BE185D] dark:text-[#F43F5E]">Questions</span>
          </h3>
          <p className="text-xs text-[#52525B] dark:text-zinc-400 mt-0.5 leading-relaxed">
            Everything you need to know about ordering from AmarMart in Bangladesh.
          </p>
        </div>

        <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-2">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full min-h-[44px] py-1.5 flex items-center justify-between gap-4 text-left text-xs sm:text-sm font-semibold text-[#111111] dark:text-white hover:text-[#BE185D] dark:hover:text-[#F43F5E] transition-colors cursor-pointer"
                >
                  <span>{item.q}</span>
                  <i
                    className={`fa-solid fa-chevron-down text-xs shrink-0 text-zinc-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#BE185D] dark:text-[#F43F5E]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="pb-2 text-xs sm:text-[13px] text-[#52525B] dark:text-zinc-400 leading-relaxed pr-6">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
