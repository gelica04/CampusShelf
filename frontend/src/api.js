export const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'

export async function api(path, { method = 'GET', body, token, signal } = {}) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Cannot reach the backend. Start the Express server on port 5000.')
  }

  const result = await response.json().catch(() => null)
  if (!response.ok || result?.success === false) {
    const message = result?.error?.details?.[0]?.message || result?.message || `Request failed (${response.status})`
    throw Object.assign(new Error(message), { status: response.status })
  }
  return result?.data
}

export const peso = value => new Intl.NumberFormat('en-PH', {
  style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 2,
}).format(Number(value) || 0)

export const sampleProducts = [
  { id:'preview-01',name:'Introduction to Programming',price:650,stock:12,course_codes:['IT01'],categories:{name:'Textbooks'},sku:'CB-001' },
  { id:'preview-02',name:'Database Systems Fundamentals',price:720,stock:11,course_codes:['IT02'],categories:{name:'School Supplies'},sku:'CB-002' },
  { id:'preview-03',name:'Web Development Essentials',price:580,stock:12,course_codes:['IT03'],categories:{name:'Programming'},sku:'CB-003' },
  { id:'preview-04',name:'Computer Networking Basics',price:620,stock:13,course_codes:['IT04'],categories:{name:'Networking'},sku:'CB-004' },
  { id:'preview-05',name:'Algorithms and Data Structures',price:750,stock:15,course_codes:['IT01'],categories:{name:'Textbooks'},sku:'CB-006' },
  { id:'preview-06',name:'JavaScript Programming Guide',price:680,stock:16,course_codes:['IT02'],categories:{name:'Programming'},sku:'CB-007' },
  { id:'preview-07',name:'Python for Beginners',price:590,stock:10,course_codes:['IT04'],categories:{name:'Programming'},sku:'CB-009' },
  { id:'preview-08',name:'IT Student Planner',price:180,stock:13,course_codes:['IT05'],categories:{name:'School Supplies'},sku:'CB-020' },
]
