/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@cyberops/types', '@cyberops/mock-data'],
  // Ensure the CERT-In template xlsx is bundled with the server output so the
  // export API route can read it in production.
  outputFileTracingIncludes: {
    '/api/cert-in/export': ['./lib/cert-in/template.xlsx'],
    '/api/reports/stage1/export': [
      './lib/reports/generate_stage1.py',
      './lib/reports/templates/stage1.docx',
    ],
    '/api/reports/stage1/export-pdf': [
      './lib/reports/generate_stage1.py',
      './lib/reports/generate_stage1_pdf.py',
      './lib/reports/templates/stage1.docx',
    ],
    '/api/reports/stage1/export-xlsx': [
      './lib/reports/generate_stage1_xlsx.py',
    ],
    '/api/reports/followup/export': [
      './lib/reports/generate_stage1.py',
      './lib/reports/generate_followup.py',
      './lib/reports/templates/followup.docx',
    ],
    '/api/reports/closure/export': [
      './lib/reports/generate_stage1.py',
      './lib/reports/generate_closure.py',
      './lib/reports/templates/closure.docx',
    ],
  },
};

export default nextConfig;
