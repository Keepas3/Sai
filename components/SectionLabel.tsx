import styles from './SectionLabel.module.css';

// Kanji + italic name + a pink line ending in a bead — the section heading
// used on the home page and the blog.
export default function SectionLabel({ kanji, text }: { kanji: string; text: string }) {
  return (
    <div className={styles.sectionLabel}>
      <span className={styles.kanji} lang="ja">{kanji}</span>
      <span className={styles.sectionText}>{text}</span>
      <span className={styles.rule} />
    </div>
  );
}
