/** Real, openly licensed photos. The people shown have no link to VACHAN or to the studies cited. */
export interface PhotoInfo {
  file: string
  width: number
  height: number
  alt: string
  caption: string
  title: string
  author: string
  license: string
  licenseUrl: string
  source: string
}

export const PHOTOS = {
  mother: {
    file: 'mother', width: 1400, height: 940,
    alt: 'A young mother in a patterned sari looks away, holding her baby against her shoulder.',
    caption: 'A mother and her son in Odisha. He came home safely from a newborn care unit. They were not part of this study.',
    title: 'Changing lives: Ante and post natal care for mums and babies in Orissa',
    author: 'DFID, UK Department for International Development',
    license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Changing_lives_Ante_and_post_natal_care_for_mums_and_babies_in_Orissa_(6835364123).jpg',
  },
  worker: {
    file: 'health-worker', width: 1400, height: 937,
    alt: 'A health worker in a pink sari prepares a syringe while a smiling mother holds her baby.',
    caption: 'A community health worker in Odisha prepares a baby’s vaccination.',
    title: 'Community health worker gives a vaccination in Odisha state, India',
    author: 'Pippa Ranger, DFID',
    license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Community_health_worker_gives_a_vaccination_in_Odisha_state,_India_(8380317750).jpg',
  },
  ambulance: {
    file: 'ambulance', width: 1390, height: 1043,
    alt: 'An ambulance boxed in by a yellow taxi and a loaded truck.',
    caption: 'An ambulance stuck in traffic in Kolkata.',
    title: 'Kolkata 62',
    author: 'juggadery',
    license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Kolkata_62_(24594187873).jpg',
  },
  blood: {
    file: 'blood', width: 1050, height: 1400,
    alt: 'A donor’s outstretched arm with a needle taped in place, squeezing a yellow ball.',
    caption: 'A donor gives blood at a hospital blood bank.',
    title: 'Blood Donation',
    author: 'Dr. Chinchu C.',
    license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Blood_Donation.jpg',
  },
} satisfies Record<string, PhotoInfo>
