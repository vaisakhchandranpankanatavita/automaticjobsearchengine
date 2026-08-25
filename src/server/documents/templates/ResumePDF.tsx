import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { TailoredResumeContent } from "@/lib/types";

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica" },
  name: { fontSize: 18, fontWeight: 700, marginBottom: 2 },
  contact: { fontSize: 9, color: "#444444", marginBottom: 12 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginTop: 12,
    marginBottom: 4,
    textTransform: "uppercase",
    borderBottom: "1 solid #cccccc",
    paddingBottom: 2,
  },
  summary: { marginBottom: 4, lineHeight: 1.4 },
  skillsRow: { flexDirection: "row", flexWrap: "wrap" },
  skill: {
    fontSize: 9,
    backgroundColor: "#f0f0f0",
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 5,
    marginRight: 4,
    marginBottom: 4,
  },
  entry: { marginBottom: 8 },
  entryHeader: { flexDirection: "row", justifyContent: "space-between" },
  entryTitle: { fontWeight: 700 },
  entryMeta: { fontSize: 9, color: "#555555" },
  bullet: { marginLeft: 8, marginBottom: 1, lineHeight: 1.35 },
});

export function ResumePDF({ content }: { content: TailoredResumeContent }) {
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.name}>{content.fullName}</Text>
        <Text style={styles.contact}>
          {[content.email, content.phone, content.location]
            .filter(Boolean)
            .join("  |  ")}
          {content.links
            ? "  |  " +
              [content.links.linkedin, content.links.github, content.links.portfolio]
                .filter(Boolean)
                .join("  |  ")
            : null}
        </Text>

        <Text style={styles.sectionTitle}>Summary</Text>
        <Text style={styles.summary}>{content.summary}</Text>

        <Text style={styles.sectionTitle}>Skills</Text>
        <View style={styles.skillsRow}>
          {content.skills.map((skill) => (
            <Text key={skill} style={styles.skill}>
              {skill}
            </Text>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Experience</Text>
        {content.experience.map((exp, i) => (
          <View key={i} style={styles.entry}>
            <View style={styles.entryHeader}>
              <Text style={styles.entryTitle}>
                {exp.title} — {exp.company}
              </Text>
              <Text style={styles.entryMeta}>
                {exp.startDate} – {exp.endDate ?? "Present"}
              </Text>
            </View>
            {exp.location ? (
              <Text style={styles.entryMeta}>{exp.location}</Text>
            ) : null}
            {exp.bullets.map((bullet, j) => (
              <Text key={j} style={styles.bullet}>
                • {bullet}
              </Text>
            ))}
          </View>
        ))}

        <Text style={styles.sectionTitle}>Education</Text>
        {content.education.map((edu, i) => (
          <View key={i} style={styles.entry}>
            <View style={styles.entryHeader}>
              <Text style={styles.entryTitle}>
                {edu.degree}
                {edu.field ? `, ${edu.field}` : ""} — {edu.school}
              </Text>
              {edu.startDate || edu.endDate ? (
                <Text style={styles.entryMeta}>
                  {edu.startDate ?? ""} {edu.endDate ? `– ${edu.endDate}` : ""}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </Page>
    </Document>
  );
}
