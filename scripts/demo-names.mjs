// The live backend's sample data names real public figures as team members,
// initiators and saved addresses. The public demo (the portfolio case study and
// its films) shows fictional people instead. Applied to the demo build only:
// the snapshot in demo-data/ and the app's own source stay as they are.

const NAMES = {
  // Team members and initiators
  "Sandeep Nailwal": "Priya Raman",
  "Vitalik Buterin": "Tomas Lindqvist",
  "Elon Musk": "Marcus Hale",
  "Robert Kiyosaki": "Daniel Okafor",
  "Donald Trump": "Grant Whitaker",
  "Brian Armstrong": "Ben Castillo",
  "John McAfee": "Owen Pryce",
  "Layah Heilpern": "Leah Morgan",
  "Nikita Sachdev": "Nisha Kapoor",
  "Ian Balina": "Ian Mercer",
  "Vinny Lingham": "Victor Lang",
  "Gavin Andresen": "Gavin Holt",
  "Tim Draper": "Theo Brandt",
  "Erik Voorhees": "Erik Solberg",
  "Anthony Pompliano": "Andre Moreau",
  // Saved addresses
  "Zhao Yan": "Lin Wei",
  "Vladmir Putin": "Mateo Ruiz",
  "Vladimir Putin": "Mateo Ruiz",
  "Christy Walton": "Clara Whitmore",
  "Diane Hendricks": "Dana Hollis",
  "Blair Parry-Okeden": "Blair Ashdown",
  "Nancy Walton Laurie": "Nora Lindell",
  "Zeng Fangquin": "Zhou Fang",
  "Cheng Xue": "Chen Xiu",
  "Ann Walton Kroenke": "Anne Kessler",
  "Denise Coates": "Denise Carver",
  "Massimiliana Landini Alleotti": "Marina Castelli",
  "Kwong Siu-hing": "Kwan Mei-ling",
  "Wang Laichun": "Wang Lu",
  "Pablo Escobar": "Pablo Serrano",
  "Kirsten Rausing": "Kirsten Aalto",
  "Abigail Johnson": "Abigail Reyes",
  "Charlene de Carvalho-Heineken": "Charlotte de Vries",
  "Iris Fontbona": "Iris Montoya",
  "Gina Rinehart": "Gina Calloway",
  "Lu Zhongfang": "Lu Jiahui",
  "Zhong Huijuan": "Zhong Yifan",
  "Laurene Powell Jobs": "Lauren Price",
  "Susanne Klatten": "Susanne Brandt",
  "Jacqueline Mars": "Jacqueline Moreau",
  "Yang Huiyan": "Yang Xinyi",
  "Julia Koch": "Julia Hartmann",
  "Charles Hoskinson": "Carl Hoffmann",
};

const EMAILS = {
  "sandeep@fmail.com": "priya.r@fmail.com",
  "sandeep@polygon.technology": "priya.r@fmail.com",
  "vbut@fmail.com": "tomas.l@fmail.com",
  "vitalik@ethereum.org": "tomas.l@fmail.com",
  "elon@x.com": "marcus.h@fmail.com",
  "robertkiyosaki@hotmail.com": "daniel.o@fmail.com",
  "trump@truth.social": "grant.w@fmail.com",
  "barmstrong@fmail.com": "ben.c@fmail.com",
  "barmstrong@coinbase.com": "ben.c@fmail.com",
  "jmcafee@skiff.com": "owen.p@fmail.com",
  "mcafee@sec.org": "owen.p@fmail.com",
  "layah.heilpern@fmail.com": "leah.m@fmail.com",
  "nikki.sachdev@fmail.com": "nisha.k@fmail.com",
  "ian.baline@fmail.com": "ian.m@fmail.com",
  "vinny.lingham@fmail.com": "victor.l@fmail.com",
  "gavin.a@fmail.com": "gavin.h@fmail.com",
  "tim.d@fmail.com": "theo.b@fmail.com",
  "erik.v@proton.com": "erik.s@proton.com",
  "a.pomp@proton.com": "andre.m@proton.com",
};

const pairs = Object.entries({ ...NAMES, ...EMAILS }).sort((a, b) => b[0].length - a[0].length);

export function renameForDemo(text) {
  let out = text;
  for (const [real, fictional] of pairs) out = out.split(real).join(fictional);
  return out;
}

/** Real names still present in a text, for the build's final check. */
export function realNamesIn(text) {
  return Object.keys(NAMES).filter((n) => text.includes(n));
}
