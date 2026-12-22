import type { BillSettings } from "@/lib/billing/shared";
import type {
  AboutContent,
  BranchesPageContent,
  ContactContent,
  DocMap,
  GalleryPageContent,
  HomeContent,
  ProductsPageContent,
  SectionsContent,
  Settings,
} from "../types";

/**
 * Built-in page copy. The site renders this until the admin saves the
 * matching document; it is also what "Reset to default" restores.
 * Text is carried over from the previous website — don't add new product claims.
 */

const settings: Settings = {
  brand: "Rupa Feeds",
  wordmark: "RUPA FEEDS",
  headerTagline: "Best Feed, Best Growth",
  logoImage: "/img/rupa-logo.png",
  nav: [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Products", href: "/products" },
    { label: "Gallery", href: "/gallery" },
    { label: "Our Branches", href: "/branches" },
  ],
  navCta: { label: "Contact Us", href: "/contact" },
  footer: {
    tagline: "Specialized fish feed designed for different feeding zones and aquaculture needs.",
    note: "All Rights Reserved.",
    contacts: [
      { label: "Email", value: "rupafeeds@gmail.com" },
      { label: "Phone", value: "9440341234" },
    ],
  },
  socials: [
    { platform: "Facebook", url: "https://www.facebook.com/Rupafeeds/" },
    { platform: "X", url: "https://x.com/RUPA_PELLETS" },
    { platform: "Instagram", url: "https://www.instagram.com/rupa_feeds/?hl=en" },
    { platform: "YouTube", url: "https://www.youtube.com/@RUPAFEEDS" },
    { platform: "WhatsApp", url: "https://wa.me/919440341234" },
  ],
  floating: { showCall: true, tel: "9440341234", showWhatsapp: true, whatsapp: "https://wa.me/919440341234" },
  seo: {
    title: "Rupa Feeds — Nutrition That Moves With Your Pond",
    description:
      "Floating, sinking and polyculture fish feed from Rupa Feeds — specialized feed for different feeding zones and aquaculture needs.",
    keywords: "fish feed, aquaculture feed, floating fish feed, sinking fish feed, polyculture feed, shrimp feed, Rupa Feeds",
  },
};

const home: HomeContent = {
  hero: {
    eyebrow: "Rupa Feeds",
    title: "Nutrition That Moves With Your Pond",
    body: "Specialized fish feed designed for different feeding zones and aquaculture needs.",
    primaryCta: { label: "Explore Our Feeds", href: "#products" },
    secondaryCta: { label: "Talk to Our Team", href: "/contact" },
    scrollHint: "Scroll to dive in",
    image: "/img/hero-intro.jpg",
    imageMobile: "/img/hero-intro-mobile.jpg",
  },
  dive: {
    eyebrow: "Below the surface",
    body: "Every pond has layers. Different fish feed at different depths — so the right feed has to reach the right zone.",
  },
  brandReturn: {
    kicker: "RUPA FEEDS",
    title: "Feed With Purpose. Grow With Confidence.",
    body: "Three feeds. Three feeding zones. One partner for your pond.",
  },
  overview: {
    eyebrow: "Our feeds",
    title: "Choose the feed that fits your pond",
    body: "Three feeds, each made for a different zone of the pond: the surface, the water column and the shared feeding ground.",
  },
  finalCta: {
    kicker: "Find your feed",
    title: "Discover the Right Feed for Your Aquaculture",
    body: "Tell us about your pond and we will help you choose between floating, sinking and polyculture feed.",
    primary: { label: "Explore Products", href: "/products" },
    secondary: { label: "Contact Us", href: "/contact" },
    image: "/img/products/floating-bag.png",
  },
};

const aboutIntroParagraphs = [
  "Established with a vision to support the Indian aquaculture industry, we specialize in scientifically formulated floating and sinking fish feeds designed to promote faster growth, superior feed conversion, stronger immunity, and sustainable farming practices.",
  "At RUPA FEEDS, we combine modern nutritional science, quality raw materials, and advanced manufacturing processes to produce feeds that meet the specific requirements of different fish species and growth stages. Every product is carefully developed to provide balanced nutrition, ensuring optimal growth performance and healthier aquatic animals.",
  "Our commitment extends beyond feed manufacturing. We work closely with fish farmers, dealers, and aquaculture professionals by providing technical guidance, feeding recommendations, and farm management support. This farmer-first approach has helped us build long-term relationships and trust across the industry.",
];
const whyPoints = [
  "Premium quality ingredients and strict quality control",
  "Scientifically balanced nutrition for better growth",
  "Improved Feed Conversion Ratio (FCR)",
  "Enhanced immunity and survival rates",
  "Reliable dealer network and customer support",
  "Sustainable and farmer-focused solutions",
];
const whyClosing =
  "Today, RUPA FEEDS continues to expand its presence across India, helping farmers maximize productivity while contributing to the growth of the aquaculture sector.";
const motto = "Our mission is simple: Deliver Superior Nutrition for Better Growth, Better Harvests, and Better Profits.";

const about: AboutContent = {
  seo: {
    title: "About Us — Rupa Feeds",
    description:
      "A fast-growing aquaculture nutrition company committed to delivering high-quality fish feed solutions that help farmers achieve higher productivity and profitability.",
    keywords: "Rupa Feeds, about Rupa Feeds, aquaculture nutrition company, fish feed manufacturer",
  },
  hero: {
    image: "/img/about-banner.jpeg",
    eyebrow: "About us",
    title: "About Rupa Feeds",
    body: "A fast-growing aquaculture nutrition company committed to delivering high-quality fish feed solutions that help farmers achieve higher productivity and profitability.",
  },
  heroVideo: "/video/about-page-video.mp4",
  heroPoster: "/img/about-banner.jpeg",
  intro: {
    eyebrow: "Who we are",
    title: "Nutrition built for Indian aquaculture",
    paragraphs: aboutIntroParagraphs,
    image: "/img/about-intro.jpeg",
    imageLabel: "Farm / harvest photo",
  },
  why: { kicker: "The RUPA difference", title: "Why farmers choose RUPA FEEDS", points: whyPoints, closing: whyClosing, motto },
  quickLinks: [
    {
      title: "Our Products",
      href: "/products",
      body: "Explore our specialized range of floating, sinking, and polyculture feeds engineered for optimal fish nutrition, better FCR, and pond productivity.",
      cta: "Explore our feeds",
    },
    {
      title: "Our Branches",
      href: "/branches",
      body: "Find our nearest branch and distribution network across key aquaculture regions for reliable feed supply, technical guidance, and farmer support.",
      cta: "Find a branch near you",
    },
  ],
  values: {
    title: "Our Core Values",
    items: [
      { icon: "trophy", title: "Quality First", body: "We never compromise on the quality of our feed formulations and manufacturing processes." },
      { icon: "handshake", title: "Farmer Partnership", body: "Building long-term relationships with farmers through trust and on-site support." },
      { icon: "bulb", title: "Innovation", body: "Continuously improving our products through research and empirical studies." },
    ],
  },
  social: { title: "Corporate Social Responsibility", body: "Follow our work with farmers and the aquaculture community." },
};

const contact: ContactContent = {
  seo: {
    title: "Contact Us — Rupa Feeds",
    description: "Questions about our feeds, technical support or becoming a dealer? Reach out and our team will be glad to help.",
    keywords: "contact Rupa Feeds, fish feed dealer, fish feed enquiry, Rupa Feeds phone number",
  },
  hero: {
    image: "/img/about-banner.jpeg",
    eyebrow: "Contact us",
    title: "Get in Touch",
    body: "Questions about our feeds, technical support or becoming a dealer? Reach out and our team will be glad to help.",
  },
  address: { title: "Our Location", lines: ["Madepalle, Eluru", "Andhra Pradesh 534004"] },
  emails: ["rupafeeds@gmail.com"],
  phones: [{ label: "9440341234", tel: "9440341234" }],
  form: {
    kicker: "Write to us",
    title: "Send Us a Message",
    body: "Fill in the form and we will get back to you.",
    success: "Thank you. Your message has been received and our team will get back to you soon.",
    failure: "Sorry, something went wrong and your message was not sent. Please try again or call us.",
  },
  dealers: {
    title: "Dealer Network",
    body: "We have a Pan-India dealer network spread across the East and West coasts of India in key farming areas.",
  },
  hours: {
    title: "Business Hours",
    rows: [
      { days: "Monday – Saturday", time: "9:00 AM – 4:30 PM" },
      { days: "Sunday", time: "Closed" },
    ],
  },
  map: {
    kicker: "Find us",
    title: "Head Office",
    embedSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3632.7171761733175!2d81.1250258!3d16.686012399999996!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a361500529b2425%3A0x479d9f3249a493ae!2sRupa%20Feeds!5e1!3m2!1sen!2sin!4v1783940044203!5m2!1sen!2sin",
  },
};

const branchesPage: BranchesPageContent = {
  seo: { title: "Our Branches — Rupa Feeds", description: "Visit or call any of our branches for our floating, sinking and polyculture feeds.", keywords: "Rupa Feeds branches, fish feed shop near me, fish feed dealer near me" },
  hero: {
    image: "/img/gallery/gallery-3.jpg",
    eyebrow: "Our branches",
    title: "Find a Rupa Feeds branch near you",
    body: "Visit or call any of our branches for our floating, sinking and polyculture feeds.",
  },
  list: { kicker: "Branch network", title: "Our Branches" },
  cta: {
    title: "Need help finding a branch?",
    body: "Get in touch and our team will point you to the nearest branch or dealer.",
    button: { label: "Contact Us", href: "/contact" },
  },
};

const galleryPage: GalleryPageContent = {
  seo: {
    title: "Gallery — Rupa Feeds",
    description:
      "Explore moments from our advanced feed manufacturing facilities, thriving pond ecosystems, hardworking farmers, and our daily commitment to aquaculture excellence.",
    keywords: "Rupa Feeds gallery, fish feed factory, aquaculture ponds, fish farming photos",
  },
  hero: {
    image: "/img/gallery/gallery-1.jpg",
    eyebrow: "Visual Journey",
    title: "Life in Aquaculture: Our Ponds, Feeds & Farmers",
    body: "Explore moments from our advanced feed manufacturing facilities, thriving pond ecosystems, hardworking farmers, and our daily commitment to aquaculture excellence.",
  },
};

const productsPage: ProductsPageContent = {
  seo: {
    title: "Products — Rupa Feeds",
    description:
      "Scientifically formulated floating, sinking and polyculture feeds for faster growth, better FCR, improved immunity, and higher farmer profits.",
    keywords: "fish feed products, floating feed, sinking feed, polyculture feed, Rupa Feeds products",
  },
  hero: {
    image: "/img/hero-intro.jpg",
    eyebrow: "Our products",
    title: "Feeds for every pond",
    body: "Scientifically formulated floating, sinking and polyculture feeds for faster growth, better FCR, improved immunity, and higher farmer profits.",
    primaryLabel: "View our feeds",
    secondary: { label: "Contact Us", href: "/contact" },
  },
  range: { kicker: "The range", title: "Three feeds, one standard of quality" },
  about: {
    kicker: "About the range",
    title: "Made for different fish, growth stages and ponds",
    paragraphs: [aboutIntroParagraphs[1], whyClosing],
    motto,
    points: whyPoints,
  },
  cta: {
    title: "Not sure which feed fits your pond?",
    body: "Tell us about your pond and our team will help you with feeding recommendations and dealer information.",
    button: { label: "Contact Us", href: "/contact" },
  },
  detail: {
    banner: "/img/gallery/gallery-2.jpg",
    relatedKicker: "Related products",
    relatedTitle: "Explore our other feeds",
    ctaTitle: "Talk to us about {name}",
    ctaBody: "Tell us about your pond and our team will help you with feeding recommendations and dealer information.",
  },
};

const sections: SectionsContent = {
  certifications: {
    show: true,
    kicker: "Quality assured",
    title: "Certifications",
    body: "RUPA FEEDS is a trusted manufacturer of premium fish feed and aquaculture nutrition solutions. Scientifically formulated floating, sinking and polyculture feeds for faster growth, better FCR, improved immunity, and higher farmer profits.",
  },
  videos: { show: true, kicker: "In the field", title: "Watch Rupa Feeds in Action" },
  testimonials: { show: true, kicker: "Farmer stories", title: "What Our Customers Say" },
};

const billing: BillSettings = {
  title: "Bill of Supply",
  signatoryLabel: "Authorised Signatory",
  footer: "Thank you for your business.",
  defaultInterestMethod: "simple",
  rupa: { name: "RUPA FEEDS", tagline: "Best Feed, Best Growth", gstin: "37BFCPS465K1ZZ", logo: "/img/rupa-logo.png", stamp: "" },
  rk: { name: "RK FEEDS", tagline: "", gstin: "37BSWPN9330F1Z4", logo: "/img/rk-feeds-logo.png", stamp: "" },
};

export const defaultDocs: DocMap = { settings, home, about, contact, branchesPage, galleryPage, productsPage, sections, billing };
