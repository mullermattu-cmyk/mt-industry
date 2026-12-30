
import portfolioTest from '../assets/portfolio-test.jpg'
import portfolioTest2 from '../assets/portfolio-test-2.jpg'
import giga from '../assets/GIGA.jpg'
import featuredVideo from '../assets/video-portfolio.mp4'

import concerto01 from '../assets/album-test/concerto-01.jpeg'
import concerto02 from '../assets/album-test/concerto-02.jpeg'
import concerto03 from '../assets/album-test/concerto-03.jpg'

import coverConcerti from '../assets/covers/cover-concerti.jpg'
import coverAutomobili from '../assets/covers/cover-automobili.jpg'
import coverPaesaggi from '../assets/covers/cover-paesaggi.jpg'
import coverRitratti from '../assets/covers/cover-ritratti.jpg'
import coverEventi from '../assets/covers/cover-eventi.jpg'

export const portfolioData = {

  featuredVideo: {
    title: 'Video principale',
    description: 'Video cinematografico selezionato per il Portfolio.',
    mediaUrl: featuredVideo
  },

  selectedPhotos: [
    {
      id: 1,
      slug: 'fotografia-01',
      title: 'Fotografia 01',
      category: 'Photography',
      description: 'Una selezione fotografica realizzata da MT INDUSTRY.',
      mediaUrl: portfolioTest,
      gallery: [portfolioTest]
    },
    {
      id: 2,
      slug: 'fotografia-02',
      title: 'Fotografia 02',
      category: 'Photography',
      description: 'Una selezione fotografica realizzata da MT INDUSTRY.',
      mediaUrl: portfolioTest2,
      gallery: [portfolioTest2]
    },
    {
      id: 3,
      slug: 'fotografia-03',
      title: 'Fotografia 03',
      category: 'Photography',
      description: 'Una selezione fotografica realizzata da MT INDUSTRY.',
      mediaUrl: giga,
      gallery: [giga]
    }
  ],

  albums: [
    {
      id: 1,
      name: 'Concerti',
      slug: 'concerti',
      category: 'Live Music',
      description:
        'La musica dal vivo, l’energia del palco e le emozioni di ogni esibizione.',
      cover: coverConcerti,
      gallery: [
        concerto02,
        concerto03
      ]
    },

    {
      id: 2,
      name: 'Automobili',
      slug: 'automobili',
      category: 'Automotive',
      description:
        'Design, dettagli e carattere raccontati attraverso la fotografia automobilistica.',
      cover: coverAutomobili,
      gallery: []
    },

    {
      id: 3,
      name: 'Paesaggi',
      slug: 'paesaggi',
      category: 'Landscape',
      description:
        'Luoghi, atmosfere e prospettive attraverso una narrazione visiva.',
      cover: coverPaesaggi,
      gallery: []
    },

    {
      id: 4,
      name: 'Ritratti',
      slug: 'ritratti',
      category: 'Portrait',
      description:
        'Volti, personalità e storie raccontate attraverso i dettagli.',
      cover: coverRitratti,
      gallery: []
    },

    {
      id: 5,
      name: 'Eventi',
      slug: 'eventi',
      category: 'Events',
      description:
        'Momenti speciali e occasioni da ricordare, raccontati attraverso immagini.',
      cover: coverEventi,
      gallery: []
    }
  ]

}
