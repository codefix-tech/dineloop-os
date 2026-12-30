const FAQS = [
  {
    q: "What is DineLoop OS (dineloop.store)?",
    a: "DineLoop OS is an Indian cloud restaurant operating system combining QR Digital Menus, AI Photo/PDF Menu Import, automated WhatsApp & Email customer retention, 5% GST POS billing, Kitchen Display (KDS), and live delivery tracking.",
  },
  {
    q: "How does DineLoop OS bring back repeat customers?",
    a: "Guests scan your table or counter QR code to claim a welcome offer and share their WhatsApp number and birthday. DineLoop OS automatically sends AI-personalized WhatsApp birthday treats, win-back offers, and festival campaigns.",
  },
  {
    q: "Can I upload my existing menu photo or PDF?",
    a: "Yes. Upload a photo (PNG, JPG, WebP) or PDF of your physical menu in Dashboard → Menu, and DineLoop OS AI automatically extracts dishes, categories, prices, veg/non-veg tags, and descriptions.",
  },
  {
    q: "How is DineLoop OS priced for Indian restaurants and cafes?",
    a: "The Customer Retention plan starts at ₹999/month (or ₹9,999/year) with QR opt-in, WhatsApp & Email automation, CRM, and Digital Menu + AI Menu Assistant. Multi-outlet Custom plans start at ₹2,999/month.",
  },
];

export function SeoStructuredDataAndFaq() {
  const baseUrl = "https://dineloop.store";
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: "DineLoop OS",
        alternateName: ["DineLoop", "dineloop.store"],
        url: baseUrl,
        logo: `${baseUrl}/icon`,
        email: "dineloop.store@gmail.com",
        sameAs: ["https://www.producthunt.com/posts/dineloop-os"],
        areaServed: {
          "@type": "Country",
          name: "India",
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "dineloop.store@gmail.com",
          availableLanguage: ["English", "Hindi"],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: "DineLoop OS",
        publisher: { "@id": `${baseUrl}/#organization` },
        inLanguage: "en-IN",
      },
      {
        "@type": "SoftwareApplication",
        name: "DineLoop OS",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: baseUrl,
        description:
          "Cloud restaurant POS, QR digital menu, AI menu import, Kitchen Display (KDS), and WhatsApp customer retention software built for Indian restaurants and cafes.",
        offers: {
          "@type": "Offer",
          price: "999",
          priceCurrency: "INR",
          availability: "https://schema.org/InStock",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <section id="faq" className="relative z-10 py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">
            Frequently Asked Questions
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Everything about DineLoop OS India
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-xs"
            >
              <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
