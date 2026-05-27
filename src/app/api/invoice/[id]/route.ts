import { NextRequest, NextResponse } from 'next/server'
import { MOCK_TRANSACTIONS } from '@/lib/mock-data'

// Strip non-ASCII chars so string.length === Buffer.byteLength stays true for xref offsets
const toAscii = (s: string) => s.replace(/[^\x20-\x7E]/g, '?')

function buildInvoicePdf(invoiceId: string, amount: number, date: string, description: string): Buffer {
  invoiceId = toAscii(invoiceId)
  description = toAscii(description)
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
  const d = new Date(date)
  const formattedDate = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`

  const lines = [
    `BT`,
    `/F1 18 Tf`,
    `72 750 Td`,
    `(INVOICE) Tj`,
    `/F1 11 Tf`,
    `0 -40 Td`,
    `(Invoice number: ${invoiceId}) Tj`,
    `0 -20 Td`,
    `(Description:   ${description}) Tj`,
    `0 -20 Td`,
    `(Amount:        $${amount.toFixed(2)} USD) Tj`,
    `0 -20 Td`,
    `(Date:          ${formattedDate}) Tj`,
    `ET`,
  ]
  const stream = lines.join('\n')

  const obj1 = `1 0 obj\n<</Type /Catalog /Pages 2 0 R>>\nendobj\n`
  const obj2 = `2 0 obj\n<</Type /Pages /Kids [3 0 R] /Count 1>>\nendobj\n`
  const obj3 = `3 0 obj\n<</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources <</Font <</F1 5 0 R>>>>>>\nendobj\n`
  const obj4 = `4 0 obj\n<</Length ${stream.length}>>\nstream\n${stream}\nendstream\nendobj\n`
  const obj5 = `5 0 obj\n<</Type /Font /Subtype /Type1 /BaseFont /Helvetica>>\nendobj\n`

  const header = `%PDF-1.4\n`
  const off1 = header.length
  const off2 = off1 + obj1.length
  const off3 = off2 + obj2.length
  const off4 = off3 + obj3.length
  const off5 = off4 + obj4.length
  const startxref = off5 + obj5.length

  const pad = (n: number) => String(n).padStart(10, '0')
  const xref = [
    `xref`,
    `0 6`,
    `0000000000 65535 f `,
    `${pad(off1)} 00000 n `,
    `${pad(off2)} 00000 n `,
    `${pad(off3)} 00000 n `,
    `${pad(off4)} 00000 n `,
    `${pad(off5)} 00000 n `,
    ``,
  ].join('\n')

  const trailer = `trailer\n<</Size 6 /Root 1 0 R>>\nstartxref\n${startxref}\n%%EOF`

  return Buffer.from(header + obj1 + obj2 + obj3 + obj4 + obj5 + xref + trailer)
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const transaction = MOCK_TRANSACTIONS.find((t) => t.id === id)

  if (!transaction) {
    return new NextResponse('Transaction not found', { status: 404 })
  }

  const pdf = buildInvoicePdf(id, transaction.amount, transaction.date, transaction.description)

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="invoice-${id}.pdf"`,
      'Content-Length': String(pdf.length),
    },
  })
}
