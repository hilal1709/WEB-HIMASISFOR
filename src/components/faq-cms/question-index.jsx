import { Button } from "@/components/ui/button";
import { matches } from "@/lib/faq-content";
import { Field, OrderButtons, Toggle } from "./fields";
import styles from "./workspace.module.css";

function QuestionFields({ card, index, value, errorPath, onField, onRemove }) {
  const path = `cards.${index}`;
  const field = (key, label, extra) => <Field path={`${path}.${key}`} label={label}
    value={key.startsWith("source.") ? card.source[key.split(".")[1]] : card[key]} errorPath={errorPath}
    onChange={(entry) => onField(`${path}.${key}`, entry)} {...extra} />;
  const selectPersona = (key, on) => onField(`${path}.personas`, on ? [...card.personas, key] : card.personas.filter((id) => id !== key));
  return <div className={styles.questionEdit}>
    {field("q", "Pertanyaan", { maxLength: 500 })}
    {field("a", "Jawaban", { multiline: true, maxLength: 5000 })}
    <div className={styles.pair}>
      {field("source.label", "Nama sumber (opsional)", { maxLength: 300 })}
      {field("source.href", "Tautan sumber", { maxLength: 2000 })}
    </div>
    {field("drawer", "Topik", { options: value.drawers.map(({ key, label }) => [key, label || "Topik baru"]) })}
    {value.personas.length > 0 && <fieldset className={styles.audiences}>
      <legend>Kelompok pembaca</legend>
      <p className={styles.hint}>Pilihan kosong berlaku untuk semua pembaca.</p>
      <div className={styles.rowActions}>
        {value.personas.map(({ key, label }) => <Toggle key={key} label={label || "Kelompok baru"} checked={card.personas.includes(key)}
          onChange={(on) => selectPersona(key, on)} />)}
      </div>
    </fieldset>}
    <div className={styles.editFooter}>
      <div className={styles.rowActions}>
        <Toggle label="Tampilkan di FAQ" checked={!card.hidden} onChange={(visible) => onField(`${path}.hidden`, !visible)} />
        <Toggle label="Tandai sebagai contoh" checked={card.sample} onChange={(sample) => onField(`${path}.sample`, sample)} />
      </div>
      <Button type="button" variant="ghost" size="sm" className="text-maroon" onClick={onRemove}>Hapus pertanyaan</Button>
    </div>
  </div>;
}

function TopicFields({ topic, index, errorPath, desks, count, onField, onRemove }) {
  const path = `drawers.${index}`;
  const field = (key, label, extra) =>
    <Field path={`${path}.${key}`} label={label} value={topic[key]} errorPath={errorPath} onChange={(entry) => onField(`${path}.${key}`, entry)} {...extra} />;
  return <div className={styles.topicEdit}>
    <div className={styles.pair}>
      {field("label", "Nama topik", { maxLength: 300 })}
      {field("code", "Kode pada kartu (opsional)", { maxLength: 20 })}
    </div>
    {field("desk", "Meja tujuan", { options: [["", "Ikuti tujuan umum"], ...desks.map(({ key, name }) => [key, name])] })}
    {field("contactHref", "Tautan setelah menyalin (opsional)", { maxLength: 2000, hint: "Kolom kosong mengikuti tautan tujuan umum." })}
    <div className={styles.pair}>
      {field("contactName", "Nama tujuan (opsional)")}
      {field("contactDescription", "Keterangan tujuan (opsional)")}
    </div>
    <div className={styles.editFooter}>
      <Toggle label="Tampilkan topik di FAQ" checked={!topic.hidden} onChange={(visible) => onField(`${path}.hidden`, !visible)} />
      <Button type="button" variant="ghost" size="sm" className="text-maroon" aria-disabled={count > 0}
        onClick={count === 0 ? onRemove : undefined}>Hapus topik</Button>
    </div>
    {count > 0 && <p className={styles.hint}>Pindahkan pertanyaan ke topik lain agar topik ini bisa dihapus.</p>}
  </div>;
}

export function FaqQuestionIndex({ value, query, topicFilter, desks, errorPath, view, actions }) {
  const groups = new Map(value.drawers.map(({ key }) => [key, []]));
  value.cards.forEach((card, i) => groups.get(card.drawer)?.push({ card, i }));
  const filtered = Boolean(query.trim());
  const topics = value.drawers.map((topic, i) => {
    const rows = groups.get(topic.key);
    const results = filtered ? rows.filter(({ card }) => card.slug === view.card || matches(card, query, topic.label)) : rows;
    return { topic, i, rows, results };
  }).filter(({ topic, results }) => (!topicFilter || topic.key === topicFilter) && (!filtered || results.length || topic.key === view.topic));

  return <div className={styles.topics}>
    {topics.length === 0 && <div className={styles.empty} role="status">
      <p>{value.drawers.length ? "Tidak ada pertanyaan yang cocok." : "Tambahkan topik untuk mulai menyusun FAQ."}</p>
      {value.drawers.length > 0 && <Button type="button" variant="outline-navy" size="sm" onClick={actions.reset}>Bersihkan filter</Button>}
    </div>}
    {topics.map(({ topic, i, rows, results }) => {
      const label = topic.label || "Topik baru";
      const topicOpen = view.topic === topic.key;
      return <section className={styles.topic} key={topic.key} data-flip-id={`topik-${topic.key}`} aria-labelledby={`faq-topic-${topic.key}`}>
        <div className={styles.topicHeading}>
          <div className={styles.topicName}>
            <h2 id={`faq-topic-${topic.key}`}>{label}</h2>
            <span>{rows.length} pertanyaan{topic.hidden && " · Disembunyikan"}</span>
          </div>
          <div className={styles.rowActions}>
            <OrderButtons label={label} up={!filtered && !topicFilter && i > 0} down={!filtered && !topicFilter && i < value.drawers.length - 1}
              onMove={(direction) => actions.moveTopic(i, direction)} />
            <Button type="button" size="sm" variant="outline-navy" onClick={() => actions.toggleTopic(topic.key)}
              aria-expanded={topicOpen} aria-controls={`faq-edit-topic-${topic.key}`}>Sunting topik</Button>
          </div>
        </div>
        <div id={`faq-edit-topic-${topic.key}`} hidden={!topicOpen}>
          {topicOpen && <TopicFields topic={topic} index={i} desks={desks} count={rows.length} errorPath={errorPath}
            onField={actions.onField} onRemove={() => actions.remove("drawers", topic.key, label)} />}
        </div>
        {results.length > 0 && <ul className={styles.questionList}>
          {results.map(({ card, i }, position) => {
            const expanded = view.card === card.slug;
            const question = card.q || "Pertanyaan baru";
            return <li key={card.slug} className={styles.question} data-flip-id={`pertanyaan-${card.slug}`}>
              <div className={styles.questionRow}>
                <button type="button" className={styles.questionButton} aria-expanded={expanded} aria-controls={`faq-edit-${card.slug}`}
                  onClick={() => actions.toggleCard(card.slug)}>
                  <span className={styles.questionText}>{question}</span>
                  <span className={styles.toggleGlyph} aria-hidden />
                </button>
                {(card.hidden || card.sample) && <span className={styles.questionStatus}>{card.hidden ? "Disembunyikan" : "Contoh"}</span>}
                <OrderButtons label={question} up={!filtered && position > 0} down={!filtered && position < results.length - 1}
                  onMove={(direction) => actions.moveCard(i, results[position + direction].i)} />
              </div>
              <div id={`faq-edit-${card.slug}`} hidden={!expanded}>
                {expanded && <QuestionFields card={card} index={i} value={value} errorPath={errorPath} onField={actions.onField}
                  onRemove={() => actions.remove("cards", card.slug, question)} />}
              </div>
            </li>;
          })}
        </ul>}
        <div className={styles.topicFooter}>
          <Button type="button" variant="ghost" size="sm" className="text-maroon" onClick={() => actions.addCard(topic.key)}>Tambah pertanyaan</Button>
        </div>
      </section>;
    })}
  </div>;
}
