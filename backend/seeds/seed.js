import bcrypt from "bcryptjs";
import { supabase } from "../src/config/supabase.js";

if (!supabase) throw new Error("Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");

const categories = [
  ["Textbooks","Required and reference books"],
  ["School Supplies","Pens, paper, notebooks and study supplies"],
  ["Programming","Programming and software development materials"],
  ["Networking","Networking and IT infrastructure materials"],
  ["Campus Merchandise","Official campus merchandise"]
];

const products = Array.from({ length: 20 }, (_, i) => ({
  name: [
    "Introduction to Programming",
    "Database Systems Fundamentals",
    "Web Development Essentials",
    "Computer Networking Basics",
    "Systems Analysis and Design",
    "Algorithms and Data Structures",
    "JavaScript Programming Guide",
    "React Development Handbook",
    "Python for Beginners",
    "IT Project Management",
    "Research Methods for IT",
    "Software Engineering Fundamentals",
    "Network Security Basics",
    "Linux Administration Guide",
    "Cloud Computing Fundamentals",
    "Campus Notebook",
    "SPC Ballpen",
    "SPC Lanyard",
    "USB Flash Drive 32GB",
    "IT Student Planner"
  ][i],
  description: `Campus bookstore academic item ${i + 1}.`,
  price: [650,720,580,620,690,750,680,720,590,640,450,700,780,730,820,120,35,150,280,180][i],
  stock: 10 + (i % 8),
  sku: `CB-${String(i + 1).padStart(3,"0")}`,
  course_codes: [`IT${String((i % 5) + 1).padStart(2,"0")}`],
  category_name: categories[i % categories.length][0],
  is_active: true,
  is_preorder: false
}));

const adminHash = await bcrypt.hash("Admin@12345", 12);
const customerHash = await bcrypt.hash("Student@12345", 12);

async function seed() {
  await supabase.from("categories").upsert(
    categories.map(([name,description]) => ({name,description})),
    { onConflict: "name" }
  );

  const { data: cats, error: catError } = await supabase.from("categories").select("id,name");
  if (catError) throw catError;
  const catMap = Object.fromEntries(cats.map(c => [c.name,c.id]));

  await supabase.from("products").upsert(
    products.map(({category_name, ...p}) => ({...p, category_id:catMap[category_name]})),
    { onConflict: "sku" }
  );

  await supabase.from("users").upsert([
    { email:"admin@campusbookstore.test", password_hash:adminHash, full_name:"Bookstore Admin", role:"admin", student_verified:true },
    { email:"student1@campusbookstore.test", password_hash:customerHash, full_name:"Student One", student_id:"STU001", role:"customer", student_verified:true },
    { email:"student2@campusbookstore.test", password_hash:customerHash, full_name:"Student Two", student_id:"STU002", role:"customer", student_verified:false }
  ], { onConflict:"email" });

  await supabase.from("coupons").upsert([
    {code:"WELCOME10",discount_percent:10,min_order_amount:300,is_active:true},
    {code:"STUDENT50",discount_amount:50,min_order_amount:500,is_active:true},
    {code:"BOOK5",discount_percent:5,min_order_amount:200,is_active:true}
  ], { onConflict:"code" });

  const start1 = new Date(Date.now() + 2*86400000);
  const start2 = new Date(Date.now() + 3*86400000);
  await supabase.from("pickup_slots").insert([
    {starts_at:start1.toISOString(),ends_at:new Date(start1.getTime()+3600000).toISOString(),capacity:10},
    {starts_at:start2.toISOString(),ends_at:new Date(start2.getTime()+3600000).toISOString(),capacity:10}
  ]);

  console.log("Seed complete.");
  console.log("20 products | 5 categories | 1 admin | 2 customers | 3 coupons | pickup slots");
  console.log("Admin: admin@campusbookstore.test / Admin@12345");
  console.log("Customer: student1@campusbookstore.test / Student@12345");
}

seed().catch(err => { console.error(err); process.exit(1); });
