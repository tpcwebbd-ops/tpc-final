/*
|-----------------------------------------
| setting up DemoPreview.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 13 December, 2026
|-----------------------------------------
*/

import { courses, whatsapp } from "./content";

export function DemoPreview() {
 return <div className="demo-form-preview"><span className="eyebrow"><span>✳</span> DEMO CLASS REGISTRATION</span><h3>Book Your Free Demo Class</h3><p>অনলাইন ফর্মটি এখনো চালু হয়নি। ডেমো ক্লাসের জন্য WhatsApp-এ আমাদের সঙ্গে যোগাযোগ করুন। শিশুদের ক্ষেত্রে অভিভাবক যোগাযোগ করবেন।</p><form aria-label="Demo class registration preview"><fieldset disabled><div className="demo-form-grid"><label>Student name<input placeholder="Student name" /></label><label>Guardian name (for kids courses)<input placeholder="Guardian name" /></label><label>Student age<input type="number" placeholder="Age" /></label><label>Contact number<input type="tel" placeholder="01XXXXXXXXX" /></label><label>WhatsApp number<input type="tel" placeholder="01XXXXXXXXX" /></label><label>Select your course<select defaultValue=""><option value="">Choose a course</option>{courses.map(c=><option key={c.id}>{c.title}</option>)}</select></label><label className="demo-form-full">Additional information (optional)<textarea rows={2}/></label><label className="demo-form-consent"><input type="checkbox"/> কোর্স ও ডেমো ক্লাসসংক্রান্ত যোগাযোগের জন্য তথ্য ব্যবহারে সম্মতি দিচ্ছি।</label></div><button type="button" disabled>Registration unavailable</button></fieldset></form><a href={whatsapp} className="demo-alternative">Chat on WhatsApp ↗</a></div>;
}
