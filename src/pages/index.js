import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import HomepageFeatures from '@site/src/components/HomepageFeatures';

import Heading from '@theme/Heading';
import styles from './index.module.css';

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={clsx('hero', styles.heroBanner)}>
      <div className="container">
        <div className={styles.heroGrid}>
          <div className={styles.heroText}>
            <Heading as="h1" className={styles.heroTitle}>
              {siteConfig.title}
            </Heading>
            <p className={styles.heroSubtitle}>{siteConfig.tagline}</p>
            <p className={styles.heroBlurb}>
              Every important idea from Dave Eddy&apos;s 7-hour{' '}
              <em>Complete Bash Scripting Course</em>, restructured into short,
              searchable lessons — plus a one-page cheat sheet and a safe-scripting
              guide you won&apos;t find in the video.
            </p>
            <div className={styles.buttons}>
              <Link className="button button--primary button--lg" to="/learn/intro">
                Start Learning →
              </Link>
              <Link
                className="button button--secondary button--lg"
                to="/learn/reference/cheatsheet">
                Jump to Cheat Sheet
              </Link>
            </div>
          </div>
          <div className={styles.terminal} aria-hidden="true">
            <div className={styles.terminalBar}>
              <span className={styles.dot} data-c="r" />
              <span className={styles.dot} data-c="y" />
              <span className={styles.dot} data-c="g" />
              <span className={styles.terminalTitle}>bash — learn</span>
            </div>
            <pre className={styles.terminalBody}>
{`$ for topic in files scripting arrays regex; do
>   echo "learning $topic ..."
> done
learning files ...
learning scripting ...
learning arrays ...
learning regex ...
$ echo "you no longer suck at bash" `}<span className={styles.cursor}>▋</span>
            </pre>
          </div>
        </div>
      </div>
    </header>
  );
}

export default function Home() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title="Learn Bash"
      description="A fast, navigable cheat-code guide to learning the Bash shell, distilled from the Complete Bash Scripting Course.">
      <HomepageHeader />
      <main>
        <HomepageFeatures />
      </main>
    </Layout>
  );
}
