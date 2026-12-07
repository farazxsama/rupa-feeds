import type { Branch, Certification, GalleryItem, Testimonial, Video } from "../types";

/**
 * Built-in collection entries, shown until the matching table has rows.
 * Branch details, certificates and testimonials come from the previous website.
 */

const phone = { phoneLabel: "9440341234", phoneTel: "9440341234" };
const email = "rupafeeds@gmail.com";

export const defaultBranches: Branch[] = [
  {
    name: "Madepalle Eluru",
    address: "Madepalle Eluru",
    ...phone,
    email,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d232466.31945663586!2d80.9540610657879!3d16.70867237121205!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a361500529b2425%3A0x479d9f3249a493ae!2sRupa%20Feeds!5e1!3m2!1sen!2sin!4v1768377477466!5m2!1sen!2sin",
  },
  {
    name: "Kaikalur",
    address: "Shop No 6, Katragadda Complex, 149/1, Eluru Road, near Lotus Medical Center, Achavaram, Lokamudi, Andhra Pradesh 521333",
    ...phone,
    email,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d116255.56502628994!2d81.00384286411972!3d16.67184016135776!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a363d0017df6569%3A0x459c1fd7cd171cc7!2sRupafeeds!5e1!3m2!1sen!2sin!4v1768377806311!5m2!1sen!2sin",
  },
  {
    name: "Gundugolanu",
    address: "kovvur road, Gundugolanu, Andhra Pradesh 534427",
    ...phone,
    email,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4524.480728541198!2d81.1702517581961!3d16.688905213788846!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a3641001eea68a1%3A0x97a4a8220b886b5f!2sRupa%20Feeds!5e1!3m2!1sen!2sin!4v1784785491847!5m2!1sen!2sin",
  },
  {
    name: "Kalidindi",
    address: "G73M+2VC, Kalidindi, Andhra Pradesh 521344",
    ...phone,
    email,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3636.1846589965235!2d81.2846886!3d16.5025805!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a3625007ec49cf5%3A0x24cea1ee6dcd27c9!2sRupa%20Feeds!5e1!3m2!1sen!2sin!4v1783938986320!5m2!1sen!2sin",
  },
  {
    name: "Ingilipaka Lanka",
    address: "High School oppo complex, Ingilipakalanka, Andhra Pradesh 521326",
    ...phone,
    email,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d457.60451002111154!2d81.12338879434859!3d16.547133489736368!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a3617a6bd0e1483%3A0x48f7e66d7826e9be!2sIngilipakalanka%2C%20Andhra%20Pradesh!5e1!3m2!1sen!2sin!4v1784787024032!5m2!1sen!2sin",
  },
  {
    name: "Gutlapadu",
    address: "CFQJ+F3V, Main Rd, Bhimavaram, Gutlapadu, Andhra Pradesh 534239",
    ...phone,
    email,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3637.3870312347344!2d81.4804472!3d16.438509800000002!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a362b003546849f%3A0xf6de036f05f508b6!2sRupa%20Feeds!5e1!3m2!1sen!2sin!4v1783939113264!5m2!1sen!2sin",
  },
];

export const defaultTestimonials: Testimonial[] = [
  {
    name: "Ravi Kumar",
    place: "Secunderabad",
    quote:
      "Since switching to RUPA FEEDS Floating Fish Feed, fish growth has been consistent and feed conversion has improved. The floating pellets reduce wastage and help me monitor feeding easily.",
    stars: 5,
  },
  {
    name: "Suresh Reddy",
    place: "Hyderabad",
    quote: "Very good quality fish feed. My fish actively consume the feed, and water quality remains better compared to many other feeds.",
    stars: 5,
  },
  {
    name: "Mahesh",
    place: "Hyderabad",
    quote: "RUPA FEEDS 28% Protein, 5% Fat Floating Feed gives excellent results. Growth rate and fish health have improved significantly.",
    stars: 5,
  },
  { name: "Prasad Rao", place: "", quote: "Reliable quality in every bag. The feed floats well and helps reduce feed loss, which saves money for farmers.", stars: 5 },
  {
    name: "Ramesh",
    place: "",
    quote: "I have been using RUPA FEEDS for several culture cycles. Consistent quality and good customer support make it my preferred choice.",
    stars: 5,
  },
  { name: "Srinivas Yadav", place: "", quote: "Excellent floating fish feed with balanced nutrition. Fish show healthy growth and good weight gain.", stars: 5 },
];

export const defaultCertifications: Certification[] = [
  { name: "GMP Certified", detail: "Good Manufacturing Practice", image: "/img/certified/gmp.jpg" },
  { name: "HACCP Certified", detail: "Hazard Analysis and Critical Control Points", image: "/img/certified/haccp.jpg" },
  { name: "ISO 9001:2015", detail: "Certified company", image: "/img/certified/iso.jpg" },
  { name: "Halal India", detail: "Halal certified", image: "/img/certified/halal.png" },
];

export const defaultVideos: Video[] = [
  { title: "Rupa Feeds", url: "https://www.youtube.com/embed/TvMVKSnOrG4" },
  { title: "Rupa Feeds", url: "https://www.youtube.com/embed/QVsnG6fpXAE" },
  { title: "Rupa Feeds", url: "https://www.youtube.com/embed/vX6ajvKVzXU" },
];

export const defaultGallery: GalleryItem[] = [
  {
    title: "Vibrant Pond Ecosystem at Dusk",
    category: "Ecosystem",
    src: "/img/gallery/gallery-1.jpg",
    alt: "Scenic sunset light reflecting across freshwater aquaculture lands",
    width: "wide",
    height: "tall",
  },
  {
    title: "Field Inspection & Farm Trails",
    category: "Operations",
    src: "/img/gallery/gallery-2.jpg",
    alt: "Field technician visiting inland aquaculture ponds along countryside trails",
    width: "standard",
    height: "tall",
  },
  {
    title: "Lakeside Rearing & Water Management",
    category: "Aquaculture",
    src: "/img/gallery/gallery-3.jpg",
    alt: "Lakeside aquaculture station with clear clean water bodies",
    width: "standard",
    height: "compact",
  },
  {
    title: "Precision Feed Production Pathways",
    category: "Manufacturing",
    src: "/img/gallery/gallery-4.jpg",
    alt: "Sunlight shining along transport roads connecting feed distribution centers",
    width: "standard",
    height: "compact",
  },
  {
    title: "Coastal Hatcheries & Brackish Water Farms",
    category: "Coastal Farming",
    src: "/img/gallery/gallery-5.jpg",
    alt: "Coastal water zones where specialized shrimp feeds are monitored",
    width: "standard",
    height: "compact",
  },
  {
    title: "Natural Water Reservoirs & Mist",
    category: "Environment",
    src: "/img/gallery/gallery-6.jpg",
    alt: "Fresh mountain source waters feeding downstream pond channels",
    width: "standard",
    height: "tall",
  },
  {
    title: "Expansive Pond Landscapes at Horizon",
    category: "Growth & Harvest",
    src: "/img/gallery/gallery-7.jpg",
    alt: "Wide horizon panorama of Indian aquaculture farming grounds",
    width: "wide",
    height: "tall",
  },
];
