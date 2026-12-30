import { PHOTOS, type PhotoInfo } from './photos'

/** Published facts only. Each was checked against the linked page on 30 December 2026. */
export interface Fact {
  figure: string
  text: string
  source: string
  url: string
  photo?: PhotoInfo
}

export const FACTS: Fact[] = [
  {
    figure: '45,000',
    text: 'women die each year from heavy bleeding after childbirth, worldwide. The figure is WHO’s “nearly 45 000”.',
    source: 'World Health Organization, October 2025',
    url: 'https://www.who.int/news/item/05-10-2025-global-health-agencies-issue-new-recommendations-to-help-end-deaths-from-postpartum-haemorrhage',
  },
  {
    figure: '28,020',
    text: 'women, 14% of deliveries studied, were sent on to a higher facility for emergency care. The records cover public facilities in four cities in the Mumbai region, 2016 to 2019.',
    source: 'Frontiers in Health Services, 2023',
    url: 'https://www.frontiersin.org/journals/health-services/articles/10.3389/frhs.2023.1168277/full',
  },
  {
    figure: '19%',
    text: 'of those referrals happened only because staff or equipment were not available. A missing anaesthetist was one common reason.',
    photo: PHOTOS.worker,
    source: 'Same study',
    url: 'https://www.frontiersin.org/journals/health-services/articles/10.3389/frhs.2023.1168277/full',
  },
  {
    figure: 'Most',
    text: 'hospitals assessed had no dedicated blood bank in the emergency department. The AIIMS team studied 100 centres and 34 district hospitals across India.',
    photo: PHOTOS.blood,
    source: 'The News Minute on the AIIMS report to NITI Aayog, 2021',
    url: 'https://www.thenewsminute.com/news/aiims-report-says-only-3-5-hospital-beds-available-emergency-care-158620',
  },
]

export const TESTIMONY = {
  quote: 'She was referred from one hospital to another',
  context:
    'The title of a 2012 study from Karnataka. Researchers interviewed ten users of emergency childbirth care. In all six cases that ended badly, the woman had been referred several times. Reaching the right care took 10 to 32 hours.',
  source: 'Vijayashree and colleagues, BMC Proceedings, 2012',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3467655/',
}
