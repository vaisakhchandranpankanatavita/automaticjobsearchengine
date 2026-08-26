import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { TailoredCoverLetterContent } from "@/lib/types";

const styles = StyleSheet.create({
  page: { padding: 48, fontSize: 11, fontFamily: "Helvetica", lineHeight: 1.5 },
  header: { marginBottom: 24 },
  name: { fontSize: 14, fontWeight: 700 },
  contact: { fontSize: 9, color: "#444444", marginTop: 2 },
  date: { marginTop: 16, marginBottom: 12 },
  recipient: { marginBottom: 16 },
  paragraph: { marginBottom: 10, textAlign: "justify" },
  signOff: { marginTop: 16 },
});

export function CoverLetterPDF({
  content,
}: {
  content: TailoredCoverLetterContent;
}) {
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.name}>{content.fullName}</Text>
          <Text style={styles.contact}>
            {[content.email, content.phone].filter(Boolean).join("  |  ")}
          </Text>
        </View>

        <Text style={styles.date}>{content.date}</Text>
        <View style={styles.recipient}>
          <Text>Hiring Team</Text>
          <Text>{content.company}</Text>
          <Text>Re: {content.jobTitle}</Text>
        </View>

        {content.body.map((paragraph, i) => (
          <Text key={i} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}

        <Text style={styles.signOff}>Sincerely,{"\n"}{content.fullName}</Text>
      </Page>
    </Document>
  );
}
