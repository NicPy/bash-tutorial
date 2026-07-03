import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

const FeatureList = [
  {
    icon: '🗺️',
    title: 'Structured as a path',
    description:
      'Ten parts take you from moving around the terminal to writing safe, real-world scripts. Follow it top to bottom, or drop into any lesson.',
  },
  {
    icon: '⚡',
    title: 'Built to look things up',
    description:
      'Short lessons, copy-paste snippets, and a single-page cheat sheet. When you forget how associative arrays work, you find it in seconds.',
  },
  {
    icon: '🛡️',
    title: 'More than the video',
    description:
      'Adds a Safe Bash guide (quoting, set -euo pipefail, ShellCheck) and a debugging chapter — the mistakes that bite you in production.',
  },
];

function Feature({icon, title, description}) {
  return (
    <div className={clsx('col col--4')}>
      <div className={styles.card}>
        <div className={styles.icon}>{icon}</div>
        <Heading as="h3">{title}</Heading>
        <p>{description}</p>
      </div>
    </div>
  );
}

export default function HomepageFeatures() {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
        <div className={styles.ctaRow}>
          <Link className="button button--primary button--lg" to="/learn/intro">
            Open the guide →
          </Link>
        </div>
      </div>
    </section>
  );
}
