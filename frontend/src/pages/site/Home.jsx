import Hero from '../../components/site/home/Hero'
import TryIt from '../../components/site/home/TryIt'
import AnnotatedLetter from '../../components/site/home/AnnotatedLetter'
import Tuesday from '../../components/site/home/Tuesday'
import YourData from '../../components/site/home/YourData'
import Story from '../../components/site/home/Story'
import BlogTeaser from '../../components/site/home/BlogTeaser'
import Faq from '../../components/site/home/Faq'
import FinalCta from '../../components/site/home/FinalCta'

export default function Home() {
  return (
    <>
      <Hero />
      <TryIt />
      <AnnotatedLetter />
      <Tuesday />
      <YourData />
      <Story />
      <BlogTeaser />
      <Faq />
      <FinalCta />
    </>
  )
}
