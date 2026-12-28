import path from "node:path";

import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { FullInvoice, Party } from "@/lib/data";
import { showDate } from "@/lib/dates";
import { stateName } from "@/lib/gst";
import { inWords, money, percent, quantity } from "@/lib/money";

const font = (name: string) => path.join(process.cwd(), "src", "assets", "fonts", name);
Font.register({ family: "Geist", fonts: [{ src: font("Geist-Regular.ttf") }, { src: font("Geist-SemiBold.ttf"), fontWeight: 600 }, { src: font("Geist-Bold.ttf"), fontWeight: 700 }] });
Font.registerHyphenationCallback((word) => [word]);

const s = StyleSheet.create({
  page: { fontFamily: "Geist", fontSize: 9, color: "#17243b", padding: 40, paddingBottom: 56, lineHeight: 1.45 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 24 },
  soft: { color: "#5b6b84" }, bold: { fontWeight: 600 },
  title: { fontSize: 20, fontWeight: 700, lineHeight: 1.2 },
  logo: { maxWidth: 130, maxHeight: 56, objectFit: "contain", marginBottom: 8 },
  head: { flexDirection: "row", backgroundColor: "#17243b", color: "#fff", paddingVertical: 6, paddingHorizontal: 8, marginTop: 22 },
  line: { flexDirection: "row", borderBottom: "1 solid #e3e8f1", paddingVertical: 7, paddingHorizontal: 8 },
  right: { textAlign: "right" },
  end: { alignItems: "flex-end" },
  name: { fontSize: 11, fontWeight: 600, lineHeight: 1.6 },
  total: { flexDirection: "row", justifyContent: "space-between", borderTop: "1 solid #17243b", paddingTop: 6, marginTop: 4, marginBottom: 4, fontSize: 12, fontWeight: 700, lineHeight: 1.6 },
  // A4 is 842 high. With "bottom" React PDF drops this text on a page that has a line height.
  foot: { position: "absolute", left: 40, right: 40, top: 806, textAlign: "center", color: "#5b6b84", fontSize: 8 },
});

const Who = ({ title, who }: { title: string; who: Party }) => (
  <View style={{ flex: 1 }}>
    <Text style={s.soft}>{title}</Text>
    <Text style={s.name}>{who.name}</Text>
    {who.address ? <Text>{who.address}</Text> : null}
    {who.state_code ? <Text>{stateName(who.state_code)} ({who.state_code})</Text> : null}
    {[who.phone, who.email].filter(Boolean).map((t) => <Text key={t}>{t}</Text>)}
    {who.gstin ? <Text style={s.bold}>GSTIN {who.gstin}</Text> : null}
  </View>
);

export function InvoiceDocument({ invoice: i, items, settings, seller, buyer, qr }: FullInvoice & { qr: string | null }) {
  const gst = i.gst_enabled;
  const columns: [string, number, (item: (typeof items)[number]) => string][] = [
    ...(gst ? [["HSN/SAC", 1.1, (x) => x.hsn] as [string, number, (item: (typeof items)[number]) => string]] : []),
    ["Quantity", 1.1, (x) => `${quantity(x.qty_milli)} ${x.unit}`.trim()],
    ["Rate", 1.4, (x) => money(x.rate_paise)],
    ...(gst ? [["GST", 0.7, (x) => percent(x.gst_bp)] as [string, number, (item: (typeof items)[number]) => string]] : []),
    ["Amount", 1.5, (x) => money(x.amount_paise)],
  ];
  const wide = columns.reduce((a, [, w]) => a + w, 3.4), width = (part: number) => `${(part / wide) * 100}%`;
  const sums: [string, number][] = [["Subtotal", i.subtotal_paise], ["Discount", -i.discount_paise], ["CGST", i.cgst_paise], ["SGST", i.sgst_paise], ["IGST", i.igst_paise], ["Round off", i.round_off_paise]];
  return (
    <Document title={i.number || "Draft invoice"} author={seller.name}>
      <Page size="A4" style={s.page}>
        <View style={s.row}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <View>{settings.logo ? <Image src={settings.logo} style={s.logo} /> : null}<Text style={s.title}>{i.status === "draft" ? "Draft invoice" : i.status === "cancelled" ? "Cancelled invoice" : gst ? "Tax invoice" : "Invoice"}</Text></View>
          <View style={s.end}>
            {i.number ? <Text style={{ ...s.bold, fontSize: 12, lineHeight: 1.6 }}>{i.number}</Text> : null}
            <Text>Date: {showDate(i.issue_date)}</Text>
            <Text>Due: {showDate(i.due_date)}</Text>
            {gst ? <Text>Place of supply: {stateName(i.place_of_supply)} ({i.place_of_supply})</Text> : null}
          </View>
        </View>
        <View style={{ ...s.row, marginTop: 22 }}><Who title="From" who={seller} /><Who title="Bill to" who={buyer} /></View>

        <View style={s.head} fixed>
          <Text style={{ width: width(3.4) }}>Item</Text>
          {columns.map(([name, part]) => <Text key={name} style={{ width: width(part), ...s.right }}>{name}</Text>)}
        </View>
        {items.map((item) => (
          <View key={item.id} style={s.line} wrap={false}>
            <Text style={{ width: width(3.4), paddingRight: 8 }}>{item.name}</Text>
            {columns.map(([name, part, value]) => <Text key={name} style={{ width: width(part), ...s.right }}>{value(item)}</Text>)}
          </View>
        ))}

        <View style={{ ...s.row, marginTop: 14 }} wrap={false}>
          <View style={{ flex: 1.3 }}>
            <Text style={s.soft}>Amount in words</Text>
            <Text style={s.bold}>{inWords(i.total_paise)}</Text>
            {settings.bank_details ? <View style={{ marginTop: 10 }}><Text style={s.soft}>Bank details</Text><Text>{settings.bank_details}</Text></View> : null}
          </View>
          <View style={{ flex: 1 }}>
            {sums.filter(([name, value]) => value || name === "Subtotal").map(([name, value]) => <View key={name} style={s.row}><Text style={s.soft}>{name}</Text><Text>{money(value)}</Text></View>)}
            <View style={s.total}><Text>Total</Text><Text>{money(i.total_paise)}</Text></View>
            {i.paid_paise ? <><View style={s.row}><Text style={s.soft}>Paid</Text><Text>{money(i.paid_paise)}</Text></View><View style={{ ...s.row, ...s.bold }}><Text>Open</Text><Text>{money(i.balance_paise)}</Text></View></> : null}
          </View>
        </View>

        <View style={{ ...s.row, marginTop: 20, alignItems: "flex-end" }} wrap={false}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {qr ? <View><Image src={qr} style={{ width: 84, height: 84 }} /><Text>Scan to pay {money(i.balance_paise)}</Text><Text style={s.soft}>{settings.upi_id}</Text></View> : <View />}
          <View style={{ width: 170 }}><Text>For {seller.name}</Text><Text style={{ marginTop: 34, paddingTop: 4, borderTop: "1 solid #9aa7bc", ...s.soft }}>Authorised signatory</Text></View>
        </View>
        {i.notes ? <Text style={{ marginTop: 18 }}>{i.notes}</Text> : null}
        {i.terms ? <View style={{ marginTop: 12 }}><Text style={s.bold}>Terms</Text><Text style={s.soft}>{i.terms}</Text></View> : null}
        <Text style={s.foot} fixed render={({ pageNumber, totalPages }) => `${i.number || "Draft"}, page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  );
}
