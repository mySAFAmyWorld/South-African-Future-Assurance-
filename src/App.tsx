import { useEffect, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import AdminPublishing, { PublicSectionFeed, PublicDirectors } from './AdminPublishing';
import StaffRoleManager from './StaffRoleManager';
import SiteSettingsManager, { type SiteSettings } from './SiteSettingsManager';

const navigation = [
  ['Home', 'home'], ['About SAFA', 'about'], ['Membership', 'membership'], ['Our Programmes', 'opportunities'], ['Jobs & Bursaries', 'jobs'],
  ['Education LEAP', 'education'], ['Your Mentor', 'mentor'], ['Development League', 'league'],
  ['Arts & Culture', 'culture'], ['Events', 'events'], ['Know Your Directors', 'directors'], ['Sponsorship & Partners', 'partnerships'], ['Contact Us', 'contact'],
];

const programmes = [
  { number: '01', title: 'Unemployment Database', text: 'A place for job seekers to build a profile, submit a CV and access future opportunity matching.', tag: 'Youth opportunities' },
  { number: '02', title: 'Education Leap', text: 'Learning support, subject guidance and a stronger path forward for Grade 9 and Grade 10 learners.', tag: 'Education' },
  { number: '03', title: 'Your Mentor', text: 'Connect young people with guidance, encouragement and practical experience from mentors.', tag: 'Mentorship' },
  { number: '04', title: 'SAFA Development League', text: 'A platform for U13 and U15 football development, teamwork and talent growth.', tag: 'Sport' },
  { number: '05', title: 'Arts, Culture & Events', text: 'Celebrate creativity, culture and community through events and youth-led expression.', tag: 'Culture' },
  { number: '06', title: 'Community & Volunteering', text: 'Take part in local initiatives and help build stronger, more connected communities.', tag: 'Community' },
];

const southAfricanDistricts: Record<string, string[]> = {
'Eastern Cape':['Alfred Nzo','Amathole','Chris Hani','Joe Gqabi','OR Tambo','Sarah Baartman','Nelson Mandela Bay','Buffalo City'],
'Free State':['Fezile Dabi','Lejweleputswa','Mangaung','Thabo Mofutsanyana','Xhariep'],
'Gauteng':['City of Ekurhuleni','City of Johannesburg','City of Tshwane','Sedibeng','West Rand'],
'KwaZulu-Natal':['Amajuba','eThekwini','Harry Gwala','iLembe','King Cetshwayo','Ugu','uMgungundlovu','uMkhanyakude','uMzinyathi','Zululand'],
'Limpopo':['Capricorn','Mopani','Sekhukhune','Vhembe','Waterberg'],
'Mpumalanga':['Ehlanzeni','Gert Sibande','Nkangala'],
'Northern Cape':['Frances Baard','John Taolo Gaetsewe','Namakwa','Pixley ka Seme','ZF Mgcawu'],
'North West':['Bojanala','Dr Kenneth Kaunda','Dr Ruth Segomotsi Mompati','Ngaka Modiri Molema'],
'Western Cape':['Cape Winelands','Central Karoo','City of Cape Town','Garden Route','Overberg','West Coast']
};
const southAfricanProvinces = Object.keys(southAfricanDistricts);

const adminTables = [
  ['Membership registrations', 'membership_registrations'],
  ['Membership applications', 'membership_applications'],
  ['Job seeker profiles', 'jobseeker_profiles'],
  ['Employment opportunities', 'safa_opportunities'],
  ['Partner / sponsor requests', 'safa_partner_requests'],
  ['Sponsorship applications', 'safa_sponsor_applications'],
  ['Organisation partnerships', 'safa_organisation_partnerships'],
  ['Education Leap enquiries', 'education_leap_enquiries'],
  ['Mentor requests', 'mentor_requests'],
  ['League registrations', 'league_registrations'],
  ['Contact messages', 'contact_messages'],
] as const;

function App() {
  const [sharedPublicationSlug] = useState<string | null>(() => typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('publication'));
  const [menuOpen, setMenuOpen] = useState(false);
  const [standaloneProgram] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const requested = new URLSearchParams(window.location.search).get('section');
    return ['education','league','jobs'].includes(requested || '') ? requested : null;
  });
  const [sharedOpportunityId] = useState<string | null>(() => typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('opportunity'));
  const [activeSection, setActiveSection] = useState(standaloneProgram || (sharedOpportunityId ? 'jobs' : 'home'));
  const [opportunityFilter, setOpportunityFilter] = useState('all');
  const [teamApplicationResult, setTeamApplicationResult] = useState<{reference:string;name:string}|null>(null);
  const [clubApplications, setClubApplications] = useState<any[]>([]);
  const [teamCredentials, setTeamCredentials] = useState<any[]>([]);
  const [leagueClub, setLeagueClub] = useState<any|null>(null);
  const [teamPlayers, setTeamPlayers] = useState<any[]>([]);
  const [teamCoaches, setTeamCoaches] = useState<any[]>([]);
  const [view, setView] = useState<'home' | 'auth' | 'dashboard' | 'club'>(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('view') === 'dashboard' ? 'dashboard' : 'home');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset' | 'newPassword'>('login');
  const [user, setUser] = useState<User | null>(null);
  const [staffRole, setStaffRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [recentMessages, setRecentMessages] = useState<Array<{id:string;full_name:string;email:string;subject:string|null;message:string;created_at:string}>>([]);

  const [formMessage, setFormMessage] = useState('');
  const [formBusy, setFormBusy] = useState(false);
  const [leagueStandings, setLeagueStandings] = useState<any[]>([]);
  const [leagueScorers, setLeagueScorers] = useState<any[]>([]);
  const [leagueClubs, setLeagueClubs] = useState<any[]>([]);
  const [educationSchools, setEducationSchools] = useState<any[]>([]);
  const [selectedEducationSchool, setSelectedEducationSchool] = useState('');
  const [employmentProvince, setEmploymentProvince] = useState('');
  const [employmentDistrict, setEmploymentDistrict] = useState('');
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [candidateSearchTerm, setCandidateSearchTerm] = useState('');
  const [candidateMatches, setCandidateMatches] = useState<any[]>([]);
  const [candidateSearchBusy, setCandidateSearchBusy] = useState(false);
  const [opportunityAdminMessage, setOpportunityAdminMessage] = useState('');
  const [publicSponsors, setPublicSponsors] = useState<any[]>([]);
  const [publicOrganisationPartners, setPublicOrganisationPartners] = useState<any[]>([]);
  const [pendingSponsors, setPendingSponsors] = useState<any[]>([]);
  const [pendingOrganisationPartners, setPendingOrganisationPartners] = useState<any[]>([]);
  const [pendingMembershipRegistrations, setPendingMembershipRegistrations] = useState<any[]>([]);
  const [membershipProvince, setMembershipProvince] = useState('');
  const [membershipDistrict, setMembershipDistrict] = useState('');
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({ organisation_name: 'South African Future Assurance', phone: '060 899 0644', email: 'myafamyworld@gmail.com', footer_message: "We don't predict the future. We create the future.", show_bank_details: false });

  async function submitPublicForm(event: FormEvent<HTMLFormElement>, table: string, build: (values: FormData) => Record<string, unknown>) {
    event.preventDefault();
    setFormMessage('');
    if (!supabase) { setFormMessage('The application system is temporarily unavailable. Please email myafamyworld@gmail.com.'); return; }
    const form = event.currentTarget;
    setFormBusy(true);
    try {
      const values = new FormData(form);
      const payload = build(values);
      const { error: saveError } = await (supabase as any).from(table).insert(payload);
      if (saveError) throw saveError;
      form.reset();
      setFormMessage('Thank you. Your information has been submitted to SAFA successfully.');
    } catch (err) {
      setFormMessage(err instanceof Error ? err.message : 'We could not submit this form. Please try again.');
    } finally { setFormBusy(false); }
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.from('safa_site_settings').select('settings').eq('id', 1).maybeSingle().then(({data}) => { if (data?.settings) setSiteSettings((current) => ({...current, ...(data.settings as SiteSettings)})); });
    Promise.all([
      supabase.from('league_public_standings').select('*'),
      supabase.from('league_public_scorers').select('*'),
      supabase.from('league_public_clubs').select('*').order('club_name'),
      supabase.from('education_public_schools').select('*').order('school_name'),
      supabase.from('safa_opportunities').select('*').eq('status','published').order('partner_featured',{ascending:false}).order('created_at',{ascending:false}),
      supabase.from('safa_sponsor_applications').select('id,organisation_name,sponsor_level,logo_path,annual_value').in('status',['approved','active']).order('annual_value',{ascending:false}),
      supabase.from('safa_organisation_partnerships').select('id,organisation_name,organisation_type,logo_path,province').eq('status','approved').order('organisation_name'),
    ]).then(([standings, scorers, clubs, schools, jobs, sponsors, organisationPartners]) => {
      setEducationSchools(schools.data ?? []);
      setOpportunities(jobs.data ?? []);
      setPublicSponsors(sponsors.data ?? []);
      setPublicOrganisationPartners(organisationPartners.data ?? []);
      setLeagueClubs(clubs.data ?? []);
      setLeagueStandings((standings.data ?? []).sort((a: any, b: any) => b.points-a.points || b.goal_difference-a.goal_difference || b.goals_for-a.goals_for));
      setLeagueScorers((scorers.data ?? []).sort((a: any, b: any) => b.goals-a.goals || b.assists-a.assists));
    });
  }, []);

  async function submitMemberRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage('');
    if (!supabase) { setFormMessage('The membership registration service is temporarily unavailable. Please try again later.'); return; }
    const form=event.currentTarget;
    const values=new FormData(form);
    const idNumber=String(values.get('national_id_number')||'').trim();
    const phone=String(values.get('cellphone_number')||'').trim();
    if(!/^[0-9]{13}$/.test(idNumber)){setFormMessage('Please enter a valid 13-digit South African ID number.');return;}
    if(phone.replace(/[^0-9]/g,'').length<9){setFormMessage('Please enter a valid cellphone number.');return;}
    setFormBusy(true);
    try{
      const {error:saveError}=await supabase.from('membership_registrations').insert({
        full_name:String(values.get('full_name')||'').trim(),
        national_id_number:idNumber,
        cellphone_number:phone,
        email:String(values.get('email')||'').trim()||null,
        province:String(values.get('province')||''),
        district:String(values.get('district')||''),
        municipality:String(values.get('municipality')||'').trim(),
        town_or_village:String(values.get('town_or_village')||'').trim()||null,
        area_or_section:String(values.get('area_or_section')||'').trim()||null,
      });
      if(saveError)throw saveError;
      form.reset();
      setMembershipProvince('');
      setMembershipDistrict('');
      setFormMessage('Your SAFA membership registration has been submitted successfully. No email verification is required. SAFA will contact you on your cellphone after reviewing your registration.');
    }catch(err){
      const message=err instanceof Error?err.message:'Membership registration could not be completed.';
      setFormMessage(message.toLowerCase().includes('duplicate')||message.toLowerCase().includes('unique')?'This ID number is already registered with SAFA. Please contact the organisation if you need help.':message);
    }finally{setFormBusy(false);}
  }

  async function submitEducationLearner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage('');
    if (!supabase) { setFormMessage('The Education LEAP registration service is temporarily unavailable. Please try again later.'); return; }
    const form = event.currentTarget;
    const values = new FormData(form);
    const grade = Number(values.get('grade'));
    const fee = grade === 9 ? 200 : grade === 10 ? 300 : 0;
    if (![9,10].includes(grade)) { setFormMessage('Please select Grade 9 or Grade 10.'); return; }
    setFormBusy(true);
    try {
      const { error: saveError } = await supabase.from('education_leap_enquiries').insert({
        user_id: user?.id || null,
        learner_name: String(values.get('learner_name') || '').trim(),
        learner_email: String(values.get('learner_email') || '').trim() || null,
        learner_phone: String(values.get('learner_phone') || '').trim() || null,
        grade,
        school: String(values.get('school_name') || '').trim(),
        guardian_name: String(values.get('guardian_name') || '').trim() || null,
        guardian_phone: String(values.get('guardian_phone') || '').trim() || null,
        subjects_needing_support: String(values.get('subjects') || '').split(',').map(x=>x.trim()).filter(Boolean),
        message: String(values.get('message') || '').trim() || null,
        programme_fee: fee,
        payment_frequency: 'monthly',
      });
      if (saveError) throw saveError;
      form.reset();
      setSelectedEducationSchool('');
      setFormMessage('Thank you. The learner registration has been received. Grade 9 is R200 per month and Grade 10 is R300 per month. SAFA will contact the parent or guardian with the next steps.');
      const { data } = await supabase.from('education_public_schools').select('*').order('school_name');
      setEducationSchools(data ?? []);
    } catch (err) {
      setFormMessage(err instanceof Error ? err.message : 'Learner registration failed. Please try again.');
    } finally { setFormBusy(false); }
  }

  async function submitSponsorship(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage('');
    if (!supabase) { setFormMessage('The sponsorship application service is temporarily unavailable.'); return; }
    const form = event.currentTarget;
    const values = new FormData(form);
    const level = String(values.get('sponsor_level') || 'general');
    const frequency = String(values.get('payment_frequency') || 'yearly');
    const fixedValues: Record<string,number> = {main:100000,semi_main:60000,primary:30000};
    const annualValue = fixedValues[level] ?? Number(values.get('annual_value') || values.get('donation_amount') || 0);
    const paymentAmount = level === 'donation'
      ? Number(values.get('donation_amount') || 0)
      : annualValue / (frequency === 'monthly' ? 12 : frequency === 'quarterly' ? 4 : 1);
    if (['main','semi_main','primary'].includes(level) && !['monthly','quarterly','yearly'].includes(frequency)) {
      setFormMessage('Choose monthly, quarterly or yearly payment for a sponsorship package.'); return;
    }
    setFormBusy(true);
    try {
      const logo = values.get('company_logo') as File;
      let logoPath: string | null = null;
      if (logo && logo.size > 0) {
        if (!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(logo.type) || logo.size > 5*1024*1024) throw new Error('Upload a PNG, JPG, WEBP or SVG logo no larger than 5 MB.');
        const safeName = logo.name.replace(/[^a-zA-Z0-9._-]/g,'_');
        logoPath = crypto.randomUUID() + '-' + safeName;
        const {error:uploadError}=await supabase.storage.from('safa-partner-logos').upload(logoPath,logo,{contentType:logo.type,upsert:false});
        if(uploadError)throw uploadError;
      }
      const {error:saveError}=await supabase.from('safa_sponsor_applications').insert({
        organisation_name:String(values.get('organisation_name')||'').trim(),
        registration_number:String(values.get('registration_number')||'').trim()||null,
        contact_person:String(values.get('contact_person')||'').trim(),
        email:String(values.get('email')||'').trim(),
        phone:String(values.get('phone')||'').trim(),
        website:String(values.get('website')||'').trim()||null,
        sponsor_level:level,
        annual_value:annualValue,
        payment_frequency:frequency,
        payment_amount:paymentAmount,
        contribution_description:String(values.get('contribution')||'').trim()||null,
        logo_path:logoPath,
        ambassador_programme:['main','semi_main','primary'].includes(level),
      });
      if(saveError)throw saveError;
      form.reset();
      setFormMessage('Sponsorship application received. Your selected place is reserved while SAFA reviews the application. Payment details and confirmation will be provided directly by SAFA.');
    } catch(err) {
      setFormMessage(err instanceof Error?err.message:'Sponsorship application could not be submitted.');
    } finally { setFormBusy(false); }
  }

  async function submitOrganisationPartner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage('');
    if (!supabase) { setFormMessage('The partnership registration service is temporarily unavailable.'); return; }
    const form=event.currentTarget;
    const values=new FormData(form);
    setFormBusy(true);
    try {
      const logo=values.get('organisation_logo') as File;
      let logoPath:string|null=null;
      if(logo&&logo.size>0){
        if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(logo.type)||logo.size>5*1024*1024)throw new Error('Upload a PNG, JPG, WEBP or SVG logo no larger than 5 MB.');
        logoPath=crypto.randomUUID()+'-'+logo.name.replace(/[^a-zA-Z0-9._-]/g,'_');
        const {error:uploadError}=await supabase.storage.from('safa-partner-logos').upload(logoPath,logo,{contentType:logo.type,upsert:false});
        if(uploadError)throw uploadError;
      }
      const {error:saveError}=await supabase.from('safa_organisation_partnerships').insert({
        organisation_name:String(values.get('organisation_name')||'').trim(),
        organisation_type:String(values.get('organisation_type')||'').trim(),
        registration_number:String(values.get('registration_number')||'').trim()||null,
        website:String(values.get('website')||'').trim()||null,
        contact_person:String(values.get('contact_person')||'').trim(),
        email:String(values.get('email')||'').trim(),
        phone:String(values.get('phone')||'').trim(),
        province:String(values.get('province')||'').trim()||null,
        municipality:String(values.get('municipality')||'').trim()||null,
        mission:String(values.get('mission')||'').trim()||null,
        collaboration_areas:String(values.get('collaboration_areas')||'').split(',').map(x=>x.trim()).filter(Boolean),
        support_offered:String(values.get('support_offered')||'').trim()||null,
        support_sought:String(values.get('support_sought')||'').trim()||null,
        logo_path:logoPath,
      });
      if(saveError)throw saveError;
      form.reset();
      setFormMessage('Your organisation partnership application has been received. SAFA will contact you after reviewing the information.');
    } catch(err) {
      setFormMessage(err instanceof Error?err.message:'Organisation partnership could not be submitted.');
    } finally { setFormBusy(false); }
  }

  async function reviewMembershipRegistration(id:string,status:'approved'|'declined') {
    if(!supabase || !['admin','super_admin'].includes(staffRole||''))return;
    const {error:saveError}=await supabase.from('membership_registrations').update({status,reviewed_at:new Date().toISOString(),reviewed_by:user?.id||null}).eq('id',id);
    if(saveError){setOpportunityAdminMessage(saveError.message);return;}
    setPendingMembershipRegistrations(prev=>prev.filter(x=>x.id!==id));
    setOpportunityAdminMessage('Membership registration status updated.');
  }

  async function reviewSafaApplication(table:'safa_sponsor_applications'|'safa_organisation_partnerships', id:string, status:'approved'|'declined') {
    if(!supabase || !['admin','super_admin'].includes(staffRole||'')) return;
    const {error:saveError}=await supabase.from(table).update({status,updated_at:new Date().toISOString()}).eq('id',id);
    if(saveError){setOpportunityAdminMessage(saveError.message);return;}
    if(table==='safa_sponsor_applications')setPendingSponsors(prev=>prev.filter(x=>x.id!==id));
    else setPendingOrganisationPartners(prev=>prev.filter(x=>x.id!==id));
    setOpportunityAdminMessage('Application status updated.');
  }

  async function submitJobseekerProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage('');
    if (!supabase || !user) { setFormMessage('Please sign in before creating your employment profile.'); return; }
    const form = event.currentTarget;
    const values = new FormData(form);
    setFormBusy(true);
    try {
      const cv = values.get('cv_file') as File;
      let cvPath: string | null = null;
      if (cv && cv.size > 0) {
        const allowed = ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowed.includes(cv.type) || cv.size > 5 * 1024 * 1024) throw new Error('Upload a PDF or Word CV no larger than 5 MB.');
        const safeName = cv.name.replace(/[^a-zA-Z0-9._-]/g,'_');
        cvPath = user.id + '/' + crypto.randomUUID() + '-' + safeName;
        const { error: uploadError } = await supabase.storage.from('safa-cvs').upload(cvPath, cv, {contentType:cv.type,upsert:false});
        if (uploadError) throw uploadError;
      }
      const qualifications = String(values.get('qualifications') || '').split(',').map(x=>x.trim()).filter(Boolean);
      const skills = String(values.get('skills') || '').split(',').map(x=>x.trim()).filter(Boolean);
      const payload = {
        user_id:user.id, full_name:String(values.get('full_name')||''), phone:String(values.get('phone')||''),
        province:employmentProvince, district:employmentDistrict, municipality:String(values.get('municipality')||''),
        town:String(values.get('town')||''), area:String(values.get('area')||''),
        highest_qualification:qualifications[0]||'', qualifications, field_of_interest:String(values.get('interest')||''),
        skills, experience_summary:String(values.get('experience')||''), years_experience:Number(values.get('years_experience')||0),
        cv_path:cvPath, consent_to_opportunity_contact:values.get('consent')==='on', visibility:'staff_only',
        profile_completed_at:new Date().toISOString(), updated_at:new Date().toISOString()
      };
      const { error: saveError } = await supabase.from('jobseeker_profiles').upsert(payload,{onConflict:'user_id'});
      if (saveError) throw saveError;
      form.reset(); setEmploymentProvince(''); setEmploymentDistrict('');
      setFormMessage('Your employment profile has been saved securely. SAFA can now match your qualifications to suitable opportunities.');
    } catch (err) {
      setFormMessage(err instanceof Error ? err.message : 'We could not save your employment profile. Please try again.');
    } finally { setFormBusy(false); }
  }

  async function submitClubApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage('');
    setTeamApplicationResult(null);
    if (!supabase) { setFormMessage('The team registration system is temporarily unavailable.'); return; }
    const values = new FormData(event.currentTarget);
    const divisions = values.getAll('divisions').map(String);
    setFormBusy(true);
    try {
      const { data, error: saveError } = await supabase.rpc('submit_league_team_application', {
        p_club_name: String(values.get('club_name') || ''),
        p_section: String(values.get('section') || 'Football'),
        p_divisions: divisions,
        p_registration_number: String(values.get('registration_number') || ''),
        p_province: String(values.get('province') || ''),
        p_municipality: String(values.get('municipality') || ''),
        p_home_ground: String(values.get('home_ground') || ''),
        p_contact_person: String(values.get('contact_person') || ''),
        p_contact_email: String(values.get('contact_email') || ''),
        p_contact_phone: String(values.get('contact_phone') || ''),
      });
      if (saveError) throw saveError;
      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.payment_reference) throw new Error('Registration saved, but no payment reference was returned. Please contact SAFA.');
      setTeamApplicationResult({reference:result.payment_reference,name:String(values.get('club_name'))});
      (event.currentTarget as HTMLFormElement).reset();
      setFormMessage('Team registration submitted. Keep your payment reference safe. SAFA will review your application and payment.');
    } catch (err) {
      setFormMessage(err instanceof Error ? err.message : 'Team registration failed. Please try again.');
    } finally { setFormBusy(false); }
  }


  async function searchEmploymentCandidates() {
    if (!supabase || !['admin','super_admin','employment_officer'].includes(staffRole || '')) return;
    const term = candidateSearchTerm.trim().toLowerCase();
    if (!term) { setCandidateMatches([]); return; }
    setCandidateSearchBusy(true);
    try {
      const { data, error: searchError } = await supabase.from('jobseeker_profiles')
        .select('id,full_name,phone,province,district,municipality,town,area,qualifications,highest_qualification,skills,years_experience,field_of_interest')
        .limit(1000);
      if (searchError) throw searchError;
      const ranked = (data || []).map(profile => {
        const qualifications = (profile.qualifications || []).join(' ').toLowerCase() + ' ' + (profile.highest_qualification || '').toLowerCase();
        const skills = (profile.skills || []).join(' ').toLowerCase();
        const exact = (profile.qualifications || []).some((q:string)=>q.toLowerCase()===term) || (profile.highest_qualification || '').toLowerCase()===term;
        const related = qualifications.includes(term) || skills.includes(term);
        const score = exact ? 100 : related ? 75 : 0;
        return {...profile,match_score:score};
      }).filter(profile=>profile.match_score>0).sort((a,b)=>b.match_score-a.match_score || b.years_experience-a.years_experience);
      setCandidateMatches(ranked);
    } catch (err) {
      setOpportunityAdminMessage(err instanceof Error ? err.message : 'Candidate search failed.');
    } finally { setCandidateSearchBusy(false); }
  }

  async function submitOpportunityAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOpportunityAdminMessage('');
    if (!supabase || !user || !['admin','super_admin'].includes(staffRole || '')) return;
    const values = new FormData(event.currentTarget);
    try {
      const partner = values.get('partner_featured') === 'on';
      const { error: saveError } = await supabase.from('safa_opportunities').insert({
        title:String(values.get('title')), organisation:String(values.get('organisation')),
        opportunity_type:String(values.get('opportunity_type')), description:String(values.get('description')),
        requirements:String(values.get('requirements')||'').split(',').map(x=>x.trim()).filter(Boolean),
        province:String(values.get('province')||''), municipality:String(values.get('municipality')||''),
        application_url:String(values.get('application_url')||''), application_email:String(values.get('application_email')||''),
        source_type:partner?'safa_partner':'staff_added', partner_featured:partner,
        status:values.get('publish')==='on'?'published':'draft', closing_date:String(values.get('closing_date')||'')||null,
        created_by:user.id
      });
      if (saveError) throw saveError;
      setOpportunityAdminMessage('Opportunity saved. Published listings now appear on the public SAFA opportunity board.');
      (event.currentTarget as HTMLFormElement).reset();
    } catch (err) {
      setOpportunityAdminMessage(err instanceof Error ? err.message : 'Opportunity could not be saved.');
    }
  }


  async function markTeamPaymentReceived(applicationId:string) {
    if(!supabase)return;
    const {error:saveError}=await supabase.from('club_applications').update({payment_status:'paid'}).eq('id',applicationId);
    if(saveError){setOpportunityAdminMessage(saveError.message);return;}
    setClubApplications(prev=>prev.map(x=>x.id===applicationId?{...x,payment_status:'paid'}:x));
  }

  async function issueTeamLogin(applicationId:string) {
    if(!supabase)return;
    try {
      const {data,error:callError}=await supabase.functions.invoke('admin-create-league-login',{body:{application_id:applicationId}});
      if(callError)throw callError;
      if(data?.error)throw new Error(data.error);
      setTeamCredentials(prev=>[{...data,id:applicationId},...prev]);
      setClubApplications(prev=>prev.filter(x=>x.id!==applicationId));
    } catch(err) {setOpportunityAdminMessage(err instanceof Error?err.message:'Could not create team login.');}
  }

  async function updateClubDetails(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();if(!supabase||!leagueClub)return;
    const values=new FormData(event.currentTarget);setFormBusy(true);setFormMessage('');
    try {
      const {data,error:saveError}=await supabase.from('league_clubs').update({
        club_name:String(values.get('club_name')),registration_number:String(values.get('registration_number')||''),
        province:String(values.get('province')||''),municipality:String(values.get('municipality')||''),
        home_ground:String(values.get('home_ground')||''),contact_person:String(values.get('contact_person')||''),
        contact_email:String(values.get('contact_email')||''),contact_phone:String(values.get('contact_phone')||'')
      }).eq('id',leagueClub.id).select('*').single();
      if(saveError)throw saveError;setLeagueClub(data);setFormMessage('Team details updated successfully.');
    } catch(err){setFormMessage(err instanceof Error?err.message:'Team details could not be updated.');}
    finally{setFormBusy(false);}
  }

  async function submitClubPlayer(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(!supabase||!leagueClub)return;
    const values=new FormData(event.currentTarget);setFormBusy(true);setFormMessage('');
    try {
      const {data:player,error:playerError}=await supabase.from('league_players').insert({
        club_id:leagueClub.id,current_club_id:leagueClub.id,full_name:String(values.get('full_name')),
        date_of_birth:String(values.get('date_of_birth')),guardian_name:String(values.get('guardian_name')||''),
        guardian_phone:String(values.get('guardian_phone')||'')
      }).select('id,full_name,date_of_birth').single();
      if(playerError)throw playerError;
      const {error:squadError}=await supabase.from('league_squad_registrations').insert({
        club_id:leagueClub.id,player_id:player.id,division:String(values.get('division')),season:'2027',status:'pending'
      });
      if(squadError)throw squadError;
      (event.currentTarget as HTMLFormElement).reset();
      const {data}=await supabase.from('league_players').select('id,full_name,date_of_birth').eq('club_id',leagueClub.id).order('created_at',{ascending:false});
      setTeamPlayers(data||[]);setFormMessage('Player saved and submitted for league review.');
    } catch(err) {setFormMessage(err instanceof Error?err.message:'Player could not be saved.');}
    finally {setFormBusy(false);}
  }

  async function submitClubCoach(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();if(!supabase||!leagueClub)return;
    const values=new FormData(event.currentTarget);setFormBusy(true);setFormMessage('');
    try {
      const {error:saveError}=await supabase.from('league_coaches').insert({
        club_id:leagueClub.id,full_name:String(values.get('full_name')),email:String(values.get('email')||''),
        phone:String(values.get('phone')||''),coaching_role:String(values.get('coaching_role')||'Coach'),
        divisions:values.getAll('coach_divisions').map(String)
      });
      if(saveError)throw saveError;
      (event.currentTarget as HTMLFormElement).reset();
      const {data}=await supabase.from('league_coaches').select('*').eq('club_id',leagueClub.id).order('created_at',{ascending:false});
      setTeamCoaches(data||[]);setFormMessage('Coach saved successfully.');
    } catch(err) {setFormMessage(err instanceof Error?err.message:'Coach could not be saved.');}
    finally {setFormBusy(false);}
  }

  const closeMenu = () => setMenuOpen(false);
  const selectSection = (id:string) => { setActiveSection(id); closeMenu(); window.scrollTo({top:0,behavior:'smooth'}); };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('newPassword');
        setView('auth');
        setNotice('Choose a new password for your SAFA account.');
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadRole() {
      setStaffRole(null);
      setRoleLoading(Boolean(user));
      setStats({});
      setRecentMessages([]);
      if (!supabase || !user) { setRoleLoading(false); return; }
      const { data, error: roleError } = await supabase
        .from('staff_roles').select('role').eq('user_id', user.id).maybeSingle();
      if (!active) return;
      if (!roleError && data?.role) setStaffRole(data.role);
      setRoleLoading(false);
    }
    loadRole();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    let active=true;
    async function loadOwnedClub(){
      if(!supabase||!user){setLeagueClub(null);return;}
      const {data}=await supabase.from('league_clubs').select('*').eq('owner_user_id',user.id).maybeSingle();
      if(!active)return;
      setLeagueClub(data||null);
      if(data){
        const [players,coaches]=await Promise.all([
          supabase.from('league_players').select('id,full_name,date_of_birth').eq('club_id',data.id).order('created_at',{ascending:false}),
          supabase.from('league_coaches').select('*').eq('club_id',data.id).order('created_at',{ascending:false})
        ]);
        if(active){setTeamPlayers(players.data||[]);setTeamCoaches(coaches.data||[]);}
      }
    }
    loadOwnedClub();
    return ()=>{active=false;};
  },[user]);

  useEffect(() => {
    let active = true;
    async function loadAdminData() {
      if (!supabase || !user || !staffRole) return;
      const counts = await Promise.all(adminTables.map(async ([label, table]) => {
        const { count, error: countError } = await supabase!.from(table).select('*', { count: 'exact', head: true });
        return [label, countError ? 0 : (count ?? 0)] as const;
      }));
      const { data } = await supabase.from('contact_messages')
        .select('id,full_name,email,subject,message,created_at')
        .order('created_at', { ascending: false }).limit(8);
      const {data:pendingClubs}=await supabase.from('club_applications').select('*').eq('status','pending').order('created_at',{ascending:false});
      const {data:pendingSponsorRows}=await supabase.from('safa_sponsor_applications').select('*').eq('status','pending').order('created_at',{ascending:false});
      const {data:pendingPartnerRows}=await supabase.from('safa_organisation_partnerships').select('*').in('status',['pending','reviewing']).order('created_at',{ascending:false});
      const {data:pendingMemberRows}=await supabase.from('membership_registrations').select('*').eq('status','pending').order('submitted_at',{ascending:false});
      if (active) {
        setStats(Object.fromEntries(counts));
        setRecentMessages(data ?? []);
        setClubApplications(pendingClubs ?? []);
        setPendingSponsors(pendingSponsorRows ?? []);
        setPendingOrganisationPartners(pendingPartnerRows ?? []);
        setPendingMembershipRegistrations(pendingMemberRows ?? []);
      }
    }
    loadAdminData();
    return () => { active = false; };
  }, [user, staffRole]);

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode); setNotice(''); setError(''); setView('auth'); closeMenu();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setNotice('');
    if (!supabase) { setError('The SAFA database connection is not configured yet.'); return; }
    setBusy(true);
    try {
      if (authMode === 'register') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { full_name: fullName.trim() }, emailRedirectTo: window.location.origin },
        });
        if (authError) throw authError;
        if (data.session) {
          setNotice('Your account has been created and you are signed in.');
          setView('home');
        } else {
          setNotice('Registration received. Please check your email for the confirmation link before signing in.');
          setAuthMode('login');
        }
      } else if (authMode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setNotice('If an account exists for this email, a password-reset link has been sent.');
        setAuthMode('login');
      } else if (authMode === 'newPassword') {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setNotice('Your password has been updated successfully.');
        setAuthMode('login');
        setView('home');
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        setNotice('You are signed in.');
        setView(new URLSearchParams(window.location.search).get('view') === 'dashboard' ? 'dashboard' : 'home');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally { setBusy(false); }
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setStaffRole(null); setView('home'); setNotice('You have signed out.');
  };

  if (sharedPublicationSlug) return <AdminPublishing publicSlug={sharedPublicationSlug} />;

  if (view === 'auth') {
    return (
      <div className="account-shell">
        <div className="account-top"><a className="brand" href="#home" onClick={() => setView('home')}>{siteSettings.logo_url ? <img className="brand-logo" src={siteSettings.logo_url} alt="SAFA logo" /> : <span className="brand-mark">SAFA</span>}<span className="brand-copy"><strong>SOUTH AFRICAN</strong><small>FUTURE ASSURANCE</small></span></a><button className="account-back" onClick={() => setView('home')}>Back to website</button></div>
        <main className="account-card">
          <p className="eyebrow blue">MY SAFA MY WORLD</p>
          <h1>{authMode === 'register' ? 'Join the movement.' : authMode === 'reset' ? 'Reset your password.' : authMode === 'newPassword' ? 'Choose a new password.' : 'Welcome back.'}</h1>
          <p className="account-intro">{authMode === 'register' ? 'Create your SAFA member account to get involved and access opportunities.' : authMode === 'reset' ? 'Enter your email address and we will send a password-reset link.' : authMode === 'newPassword' ? 'Enter a new password of at least 8 characters.' : 'Sign in to access your SAFA member account.'}</p>
          {notice && <div className="account-alert success" role="status">{notice}</div>}
          {error && <div className="account-alert error" role="alert">{error}</div>}
          <form className="account-form" onSubmit={handleAuth}>
            {authMode === 'register' && <label>Full name<input value={fullName} onChange={e=>setFullName(e.target.value)} autoComplete="name" required minLength={2} placeholder="Your full name"/></label>}
            {authMode !== 'newPassword' && <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com"/></label>}
            {authMode !== 'reset' && <label>Password<div className="password-field"><input type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={authMode==='login'?'current-password':'new-password'} required minLength={authMode==='login'?1:8} placeholder={authMode==='register'?'At least 8 characters':'Your password'}/><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?'Hide':'Show'}</button></div>{authMode==='register' && <small>Use at least 8 characters. Keep your password private.</small>}</label>}
            <button className="button button-primary account-submit" type="submit" disabled={busy || !isSupabaseConfigured}>{busy?'Please wait…':authMode==='register'?'Create account':authMode==='reset'?'Send reset link':authMode==='newPassword'?'Update password':'Sign in'} <span>→</span></button>
          </form>
          <div className="account-links">
            {authMode==='login' && <><button onClick={()=>{setAuthMode('reset');setNotice('');setError('');}}>Forgot password?</button><p>New to SAFA? <button onClick={()=>{setAuthMode('register');setNotice('');setError('');}}>Create an account</button></p></>}
            {authMode==='register' && <p>Already registered? <button onClick={()=>{setAuthMode('login');setNotice('');setError('');}}>Sign in</button></p>}
            {authMode==='reset' && <p>Remembered your password? <button onClick={()=>{setAuthMode('login');setNotice('');setError('');}}>Return to sign in</button></p>}
          </div>
          <p className="account-foot">Your information is protected by SAFA account security and database access controls.</p>
        </main>
      </div>
    );
  }

  if (view === 'club') {
    return <div className="admin-shell">
      <header className="admin-header"><div><strong>{leagueClub?.club_name||'SAFA Team Portal'}</strong><span className="admin-user">{user?.email}</span></div><button className="account-back" onClick={signOut}>Sign out</button></header>
      <main className="admin-main"><p className="eyebrow blue">SAFA DEVELOPMENT LEAGUE · TEAM PORTAL</p><h1>{leagueClub?.club_name||'Team portal'}</h1>
        <p className="admin-welcome">Add and manage your players and coaches. Player registrations are sent to SAFA for review.</p>
        <div className="admin-stats"><article><span>Payment reference</span><strong style={{fontSize:18}}>{leagueClub?.payment_reference||'Contact SAFA'}</strong></article><article><span>Divisions</span><strong style={{fontSize:18}}>{(leagueClub?.divisions||[]).join(', ')}</strong></article></div>
        {formMessage&&<p className="form-feedback" role="status">{formMessage}</p>}
        <form className="application-card team-details-form" onSubmit={updateClubDetails}>
          <p className="card-tag">TEAM PROFILE</p><h3>Edit team details</h3>
          <label>Team name<input name="club_name" required defaultValue={leagueClub?.club_name||''}/></label>
          <label>Registration number<input name="registration_number" defaultValue={leagueClub?.registration_number||''}/></label>
          <label>Province<input name="province" defaultValue={leagueClub?.province||''}/></label>
          <label>Municipality<input name="municipality" defaultValue={leagueClub?.municipality||''}/></label>
          <label>Home ground<input name="home_ground" defaultValue={leagueClub?.home_ground||''}/></label>
          <label>Representative<input name="contact_person" defaultValue={leagueClub?.contact_person||''}/></label>
          <label>Team email<input name="contact_email" type="email" defaultValue={leagueClub?.contact_email||''}/></label>
          <label>Contact phone<input name="contact_phone" defaultValue={leagueClub?.contact_phone||''}/></label>
          <button className="button button-primary" disabled={formBusy}>Save team changes →</button>
        </form>
        <div className="application-grid">
          <form className="application-card" onSubmit={submitClubPlayer}><p className="card-tag">PLAYER REGISTRATION</p><h3>Add a player</h3>
            <label>Player full name<input name="full_name" required/></label><label>Date of birth<input name="date_of_birth" type="date" required/></label>
            <label>Division<select name="division" required defaultValue=""><option value="" disabled>Select division</option>{(leagueClub?.divisions||[]).map((d:string)=><option key={d}>{d}</option>)}</select></label>
            <label>Parent / guardian name<input name="guardian_name" required/></label><label>Guardian phone<input name="guardian_phone" type="tel" required/></label>
            <button className="button button-primary" disabled={formBusy}>Save player →</button>
          </form>
          <form className="application-card" onSubmit={submitClubCoach}><p className="card-tag">COACH REGISTRATION</p><h3>Add a coach</h3>
            <label>Coach full name<input name="full_name" required/></label><label>Email<input name="email" type="email"/></label><label>Phone<input name="phone" type="tel"/></label>
            <label>Role<select name="coaching_role"><option>Head Coach</option><option>Assistant Coach</option><option>Goalkeeper Coach</option><option>Team Manager</option><option>Coach</option></select></label>
            <fieldset className="coach-division-list"><legend>Divisions</legend>{(leagueClub?.divisions||[]).map((d:string)=><label key={d}><input type="checkbox" name="coach_divisions" value={d}/>{d}</label>)}</fieldset>
            <button className="button button-primary" disabled={formBusy}>Save coach →</button>
          </form>
        </div>
        <section className="admin-list"><h2>Registered players</h2>{teamPlayers.length?teamPlayers.map(p=><article className="message-row" key={p.id}><div><strong>{p.full_name}</strong><span>{p.date_of_birth}</span></div></article>):<p className="empty-state">Players you add will appear here.</p>}</section>
        <section className="admin-list"><h2>Registered coaches</h2>{teamCoaches.length?teamCoaches.map(p=><article className="message-row" key={p.id}><div><strong>{p.full_name}</strong><span>{p.coaching_role} · {p.email||p.phone||''}</span></div></article>):<p className="empty-state">Coaches you add will appear here.</p>}</section>
      </main>
    </div>;
  }

  if (view === 'dashboard') {
    return (
      <div className="admin-shell">
        <header className="admin-header"><a className="brand" href="#home" onClick={()=>setView('home')}>{siteSettings.logo_url ? <img className="brand-logo" src={siteSettings.logo_url} alt="SAFA logo" /> : <span className="brand-mark">SAFA</span>}<span className="brand-copy"><strong>SOUTH AFRICAN</strong><small>FUTURE ASSURANCE</small></span></a><div><span className="admin-user">{user?.email}</span><button className="account-back" onClick={signOut}>Sign out</button></div></header>
        <main className="admin-main">
          <p className="eyebrow blue">SAFA MANAGEMENT</p><h1>Administration dashboard</h1>
          {!user ? <section className="admin-pending"><h2>Staff sign-in required</h2><p>This area is restricted to authorised SAFA staff.</p><button className="button button-primary" onClick={()=>openAuth('login')}>Sign in securely</button></section> : roleLoading ? <section className="admin-pending"><p>Checking your staff permissions…</p></section> : leagueClub ? <section className="admin-pending"><h2>Team account detected</h2><p>Open your private team management area.</p><button className="button button-primary" onClick={()=>setView('club')}>Open team portal</button></section> : !staffRole ? <section className="admin-pending"><h2>Administrator access not yet assigned</h2><p>Your account is signed in, but it does not currently have a staff role. For security, administrator access must be assigned by the database owner after verifying the intended administrator's email.</p><p>Signed in as <strong>{user.email}</strong></p><button className="button button-primary" onClick={()=>setView('home')}>Return to website</button></section> : <>
            <p className="admin-welcome">Signed in with <strong>{staffRole.replace('_',' ')}</strong> permissions.</p>
            <div className="admin-stats">{adminTables.map(([label])=><article key={label}><span>{label}</span><strong>{stats[label] ?? '—'}</strong></article>)}</div>
            {staffRole === 'super_admin' && <StaffRoleManager />}
            {['admin','super_admin'].includes(staffRole || '') && <SiteSettingsManager onSaved={setSiteSettings} />}
            {['admin','super_admin'].includes(staffRole || '') && <AdminPublishing />}
            {['admin','super_admin','employment_officer'].includes(staffRole || '') && <section className="admin-list">
              <div className="admin-list-head"><div><p className="eyebrow blue">QUALIFICATION SEARCH</p><h2>Find suitable job seekers</h2></div></div>
              <div className="candidate-search"><input value={candidateSearchTerm} onChange={e=>setCandidateSearchTerm(e.target.value)} placeholder="Type a qualification, e.g. N6 Business Management"/><button className="button button-primary" onClick={searchEmploymentCandidates} disabled={candidateSearchBusy}>{candidateSearchBusy?'Searching…':'Search profiles'}</button></div>
              {candidateMatches.map(person=><article className="message-row" key={person.id}><div><strong>{person.full_name || 'Job seeker'} · {person.match_score}% match</strong><span>{(person.qualifications||[]).join(', ') || person.highest_qualification} · {person.years_experience||0} years experience</span><p>{[person.town,person.municipality,person.district,person.province].filter(Boolean).join(', ')} · {person.phone||'No phone listed'}</p></div></article>)}
              {candidateSearchTerm.trim()!==''&&candidateMatches.length===0&&!candidateSearchBusy&&<p className="empty-state">No matching profiles loaded. Search by the qualification name or a phrase contained in the profile.</p>}
            </section>}
            {['admin','super_admin'].includes(staffRole || '') && <section className="admin-list">
              <p className="eyebrow blue">OPPORTUNITY MANAGEMENT</p><h2>Publish jobs, bursaries and study opportunities</h2>
              {opportunityAdminMessage&&<p className="form-feedback" role="status">{opportunityAdminMessage}</p>}
              <form className="application-card" onSubmit={submitOpportunityAdmin}>
                <label>Opportunity title<input name="title" required/></label><label>Company / organisation<input name="organisation" required/></label>
                <label>Type<select name="opportunity_type"><option value="job">Job</option><option value="internship">Internship</option><option value="learnership">Learnership</option><option value="graduate_programme">Graduate programme</option><option value="bursary">Bursary / scholarship</option><option value="university_application">University / college application</option><option value="university_registration">University registration</option><option value="volunteer">Volunteer</option><option value="other">Other</option></select></label>
                <label>Description and application instructions<textarea name="description" rows={4} required/></label><label>Required qualifications / skills (comma separated)<input name="requirements"/></label>
                <label>Province / coverage<input name="province"/></label><label>Municipality<input name="municipality"/></label><label>Application website URL<input name="application_url" type="url"/></label><label>Application email<input name="application_email" type="email"/></label><label>Official source name<input name="source_name"/></label><label>Official source / advert URL<input name="source_url" type="url"/></label><label>Opening date (if announced)<input name="opening_date" type="date"/></label><label>Closing date<input name="closing_date" type="date"/></label>
                <label className="consent-row"><input type="checkbox" name="partner_featured"/> Direct SAFA partner opportunity (feature at the top)</label>
                <label className="consent-row"><input type="checkbox" name="publish" defaultChecked/> Publish this opportunity now</label>
                <button className="button button-primary">Save opportunity →</button>
              </form>
            </section>}
            <section className="admin-list">
              <div className="admin-list-head"><div><p className="eyebrow blue">DEVELOPMENT LEAGUE</p><h2>Pending team applications</h2></div><span>{clubApplications.length} pending</span></div>
              {clubApplications.length===0?<p className="empty-state">No pending team applications.</p>:clubApplications.map(app=><article className="message-row" key={app.id}><div><strong>{app.club_name}</strong><span>{app.section} · {(app.divisions||[]).join(', ')} · {app.contact_email}</span><p>Payment reference: <strong>{app.payment_reference}</strong> · Payment: {app.payment_status||'pending'}</p><p>{app.contact_person} · {app.contact_phone}</p><button className="button button-primary" onClick={()=>app.payment_status==='paid'?issueTeamLogin(app.id):markTeamPaymentReceived(app.id)}>{app.payment_status==='paid'?'Approve & generate team login':'Confirm payment received'}</button></div></article>)}
              {teamCredentials.map(item=><article className="application-card" key={item.id}><h3>Team login created: {item.team_name}</h3><p>Email: <strong>{item.email}</strong></p><p>Temporary password: <strong>{item.temporary_password}</strong></p><button className="button button-primary" type="button" onClick={()=>navigator.clipboard?.writeText('Email: '+item.email+'; Temporary password: '+item.temporary_password)}>Copy credentials</button><p className="small-note">Share this temporary password privately and ask the team to change it after signing in.</p></article>)}
            </section>
            <section className="admin-list">
              <div className="admin-list-head"><div><p className="eyebrow blue">DEVELOPMENT LEAGUE</p><h2>Pending team applications</h2></div><span>{clubApplications.length} pending</span></div>
              {clubApplications.length===0?<p className="empty-state">No pending team applications.</p>:clubApplications.map(app=><article className="message-row" key={app.id}><div><strong>{app.club_name}</strong><span>{app.section} · {(app.divisions||[]).join(', ')} · {app.contact_email}</span><p>Payment reference: <strong>{app.payment_reference}</strong> · Payment: {app.payment_status||'pending'}</p><p>{app.contact_person} · {app.contact_phone}</p><button className="button button-primary" onClick={()=>issueTeamLogin(app.id)}>Approve & generate team login</button></div></article>)}
              {teamCredentials.map(item=><article className="application-card" key={item.id}><h3>Team login created: {item.team_name}</h3><p>Payment reference: {item.payment_reference}</p><p>Email: <strong>{item.email}</strong></p><p>Temporary password: <strong>{item.temporary_password}</strong></p><button className="button button-primary" type="button" onClick={()=>navigator.clipboard?.writeText('Email: '+item.email+'; Temporary password: '+item.temporary_password)}>Copy credentials</button><p className="small-note">Share this temporary password privately. The team should change it after signing in.</p></article>)}
            </section>
            <section className="admin-list">
              <div className="admin-list-head"><div><p className="eyebrow blue">MEMBERSHIP REVIEW</p><h2>New member registrations</h2></div><span>{pendingMembershipRegistrations.length} pending</span></div>
              {pendingMembershipRegistrations.length===0?<p className="empty-state">No pending membership registrations.</p>:pendingMembershipRegistrations.map(item=><article className="message-row" key={item.id}><div><strong>{item.full_name}</strong><span>ID number: {item.national_id_number} · Cellphone: {item.cellphone_number}</span><p>{item.province} · {item.district} · {item.municipality}{item.town_or_village?', '+item.town_or_village:''}{item.area_or_section?', '+item.area_or_section:''}</p>{item.email&&<p>{item.email}</p>}<button className="button button-primary" onClick={()=>reviewMembershipRegistration(item.id,'approved')}>Approve member</button> <button className="button button-light" onClick={()=>reviewMembershipRegistration(item.id,'declined')}>Decline</button></div><time>{new Date(item.submitted_at).toLocaleDateString()}</time></article>)}
            </section>
            <section className="admin-list">
              <div className="admin-list-head"><div><p className="eyebrow blue">SPONSORSHIP REVIEW</p><h2>Pending company sponsorships</h2></div><span>{pendingSponsors.length} pending</span></div>
              {pendingSponsors.length===0?<p className="empty-state">No pending sponsorship applications.</p>:pendingSponsors.map(item=><article className="message-row" key={item.id}><div><strong>{item.organisation_name} · {String(item.sponsor_level).replace('_',' ')}</strong><span>{item.email} · {item.phone} · R{Number(item.annual_value).toLocaleString('en-ZA')} per year</span><p>{item.payment_frequency} payments of R{Number(item.payment_amount).toLocaleString('en-ZA')} · {item.contribution_description||'No additional notes'}</p><button className="button button-primary" onClick={()=>reviewSafaApplication('safa_sponsor_applications',item.id,'approved')}>Approve sponsor</button> <button className="button button-light" onClick={()=>reviewSafaApplication('safa_sponsor_applications',item.id,'declined')}>Decline</button></div></article>)}
            </section>
            <section className="admin-list">
              <div className="admin-list-head"><div><p className="eyebrow blue">ORGANISATION NETWORK</p><h2>Pending organisation partners</h2></div><span>{pendingOrganisationPartners.length} pending</span></div>
              {pendingOrganisationPartners.length===0?<p className="empty-state">No pending organisation partnership applications.</p>:pendingOrganisationPartners.map(item=><article className="message-row" key={item.id}><div><strong>{item.organisation_name}</strong><span>{item.organisation_type} · {item.email} · {item.phone}</span><p>{item.mission||'No mission statement'} · Collaboration: {(item.collaboration_areas||[]).join(', ')}</p><button className="button button-primary" onClick={()=>reviewSafaApplication('safa_organisation_partnerships',item.id,'approved')}>Approve organisation partner</button> <button className="button button-light" onClick={()=>reviewSafaApplication('safa_organisation_partnerships',item.id,'declined')}>Decline</button></div></article>)}
            </section>
            <section className="admin-list"><div className="admin-list-head"><div><p className="eyebrow blue">INBOX</p><h2>Recent contact enquiries</h2></div><span>{recentMessages.length} shown</span></div>
              {recentMessages.length===0 ? <p className="empty-state">No contact enquiries have been received yet.</p> : recentMessages.map(item=><article className="message-row" key={item.id}><div><strong>{item.full_name}</strong><span>{item.email} · {item.subject || 'General enquiry'}</span><p>{item.message}</p></div><time>{new Date(item.created_at).toLocaleDateString()}</time></article>)}
            </section>
          </>}
        </main>
      </div>
    );
  }

  return (
    <>
      {standaloneProgram ? <div className="standalone-program-bar"><strong>SAFA · {standaloneProgram === 'education' ? 'EDUCATION LEAP' : standaloneProgram === 'league' ? 'DEVELOPMENT LEAGUE' : 'JOBS, BURSARIES & STUDY OPPORTUNITIES'}</strong><a href="https://mysafamyworld.github.io/South-African-Future-Assurance/">Visit the main SAFA website ↗</a></div> : <>
        <div className="announcement">SOUTH AFRICAN FUTURE ASSURANCE <span>•</span> MY SAFA MY WORLD</div>
        <header className="site-header">
          <a className="brand" href="#home" onClick={e=>{e.preventDefault();selectSection('home');}} aria-label="SAFA home">{siteSettings.logo_url ? <img className="brand-logo" src={siteSettings.logo_url} alt="SAFA logo" /> : <span className="brand-mark">SAFA</span>}<span className="brand-copy"><strong>SOUTH AFRICAN</strong><small>FUTURE ASSURANCE</small></span></a>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen}><span></span><span></span><span></span></button>
          <nav className={menuOpen ? 'main-nav open' : 'main-nav'}>
            {navigation.map(([label, id]) => <a key={id} href={`#${id}`} aria-current={activeSection===id?'page':undefined} onClick={e=>{e.preventDefault();selectSection(id);}}>{label}</a>)}
            <a className="nav-join" href="#membership" onClick={e=>{e.preventDefault();selectSection('membership');}}>Join SAFA <span>↗</span></a>
          </nav>
          <div className="header-account">{user ? <button onClick={()=>setView(leagueClub?'club':'dashboard')}>My account ↗</button> : <button onClick={()=>openAuth('login')}>Member login</button>}</div>
        </header>
        {notice && <div className="home-notice" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss message">×</button></div>}
      </>}
      {sharedOpportunityId&&<div className="safa-opportunity-page">
        <div className="safa-opportunity-top"><span>MY SAFA MY WORLD · SAFA OPPORTUNITY BOARD</span><a href={window.location.pathname+'?section=jobs'}>Back to all opportunities</a></div>
        {(()=>{const item=opportunities.find(job=>String(job.id)===sharedOpportunityId);return item?<article className="safa-opportunity-detail">
          <p className="eyebrow blue">SHARED THROUGH MY SAFA MY WORLD</p><h1>{item.title}</h1><p className="safa-opportunity-provider">{item.organisation} · {String(item.opportunity_type).replaceAll('_',' ')}</p>
          <p className="safa-opportunity-description">{item.description}</p>
          {item.requirements?.length>0&&<><h2>Requirements / what to prepare</h2><ul>{item.requirements.map((req:string,i:number)=><li key={i}>{req}</li>)}</ul></>}
          {item.province&&<p><strong>Location:</strong> {item.province}{item.municipality?', '+item.municipality:''}</p>}
          {item.opening_date&&<p><strong>Opening date:</strong> {new Date(item.opening_date+'T00:00:00').toLocaleDateString()}</p>}
          {item.closing_date&&<p><strong>Closing date:</strong> {new Date(item.closing_date+'T00:00:00').toLocaleDateString()}</p>}
          {item.source_name&&<p><strong>Information source:</strong> {item.source_name}</p>}
          <div className="safa-opportunity-notice">You are viewing this opportunity through <strong>MY SAFA MY WORLD</strong>, a South African Future Assurance (SAFA) opportunity-sharing service. SAFA is not the employer, bursary funder or university. Always confirm details and submit applications through the official provider.</div>
          {item.application_url&&<a className="button button-primary" href={item.application_url} target="_blank" rel="noopener noreferrer">Continue to the official provider ↗</a>}
          {item.source_url&&<a className="safa-source-link" href={item.source_url} target="_blank" rel="noopener noreferrer">Read the original advert / official information ↗</a>}
          <p className="small-note">Never pay an individual to secure a job, bursary or university place. Check the official provider's website and contact details.</p>
          <a className="safa-return-link" href={window.location.pathname+'?section=jobs'}>Explore more opportunities on SAFA →</a>
        </article>:<div className="safa-opportunity-detail"><p>Loading opportunity details…</p><a href={window.location.pathname+'?section=jobs'}>Return to the SAFA opportunity board</a></div>})()}
      </div>}
      <main id="home">
        <section data-section="home" className={activeSection==='home'?'hero active-section':'hero'}>
          <PublicSectionFeed sectionKey="home" /><div className="hero-glow"></div><div className="hero-content"><p className="eyebrow"><span></span> A movement for possibility</p><h1>MY SAFA.<br /><em>MY WORLD.</em></h1><p className="hero-lead">We don't predict the future.<br /><strong>We create the future.</strong></p><p className="hero-support">Let's walk tall. We can't be ignored forever.</p><div className="hero-actions"><button className="button button-light" onClick={()=>selectSection('membership')}>Become a member <span>→</span></button><a className="text-link" href="#about">Discover our mission <span>↓</span></a></div></div><div className="hero-side-note">YOUR VOICE · YOUR FUTURE · YOUR POWER</div><div className="hero-bottom"><span>01 / BUILDING TOMORROW</span><span>UNITED IN PURPOSE</span></div></section>
        <section data-section="directors" className={activeSection==='directors'?'section-wrap active-section':'section-wrap'}><PublicDirectors /></section>
        <section data-section="about" className={activeSection==='about'?'intro section-wrap active-section':'intro section-wrap'} id="about">
          <PublicSectionFeed sectionKey="about" /><div className="section-kicker">WHO WE ARE <span>01</span></div><div className="intro-grid"><h2>We are who<br /><em>we think we are.</em></h2><div className="intro-copy"><p className="large-copy">South African Future Assurance (SAFA) is committed to helping young people and communities turn potential into progress.</p><p>We work to widen access to opportunity through education, mentorship, sport, culture, skills development and community participation. Our vision is a future shaped by people who have the confidence and support to create it.</p><a className="under-link" href="#opportunities">Explore what we do <span>→</span></a></div></div></section>
        <section data-section="about" className={activeSection==='about'?'mission-band active-section':'mission-band'}>
          <PublicSectionFeed sectionKey="about" /><div className="mission-inner"><span className="quote-mark">“</span><p>Let's walk tall.<br /><strong>We can't be ignored forever.</strong></p><span className="mission-label">A MESSAGE TO THE NEXT GENERATION</span></div></section>
        <section data-section="opportunities" className={activeSection==='opportunities'?'programmes section-wrap active-section':'programmes section-wrap'} id="opportunities">
          <PublicSectionFeed sectionKey="opportunities" /><div className="section-kicker">OUR WORK <span>02</span></div><div className="section-heading"><div><p className="eyebrow blue">TURNING PURPOSE INTO ACTION</p><h2>Where potential<br /><em>meets opportunity.</em></h2></div><p>Explore the programmes and platforms through which SAFA supports young people and strengthens communities.</p></div><div className="programme-grid">{programmes.map(item=><article className="programme-card" key={item.number}><div className="card-top"><span>{item.number}</span><span className="card-arrow">↗</span></div><p className="card-tag">{item.tag}</p><h3>{item.title}</h3><p className="card-text">{item.text}</p><a href="#membership" aria-label={`Learn about ${item.title}`}>Learn more <span>→</span></a></article>)}</div></section>
          <section data-section="jobs" className={activeSection==='jobs'?'employment-opportunities active-section':'employment-opportunities'} id="jobs">
          <PublicSectionFeed sectionKey="jobs" />
            <div className="section-heading"><div><p className="eyebrow blue">SAFA OPPORTUNITY BOARD</p><h2>Find your next<br/><em>opportunity.</em></h2></div><p>Open to everyone — members and visitors. Jobs, internships, learnerships, bursaries and university application or registration windows. Check each official source before applying.</p></div>
            <button type="button" className="button button-primary" onClick={()=>navigator.clipboard?.writeText(window.location.origin+window.location.pathname+'?section=jobs')}>Copy public Jobs & Bursaries link ↗</button>
            <div className="opportunity-filters">{[['all','All opportunities'],['job','Jobs'],['internship','Internships'],['learnership','Learnerships'],['graduate_programme','Graduate programmes'],['bursary','Bursaries'],['university_application','University applications'],['university_registration','University registration']] .map(([value,label])=><button type="button" key={value} className={opportunityFilter===value?'selected':''} onClick={()=>setOpportunityFilter(value)}>{label}</button>)}</div>
            <div className="application-grid">
              {opportunities.filter(job=>opportunityFilter==='all'||job.opportunity_type===opportunityFilter).map(job=><article className="application-card opportunity-card" key={job.id}>
                {job.partner_featured&&<span className="partner-opportunity-label">SAFA PARTNER OPPORTUNITY</span>}
                <p className="card-tag">{String(job.opportunity_type).replaceAll('_',' ')} · {job.organisation}</p><h3>{job.title}</h3><p>{job.description}</p>
                {job.requirements?.length>0&&<ul>{job.requirements.map((item:string,i:number)=><li key={i}>{item}</li>)}</ul>}
                {job.province&&<p className="small-note">Location: {job.province}{job.municipality?', '+job.municipality:''}</p>}
                {job.opening_date&&<p className="small-note">Opens: {new Date(job.opening_date+'T00:00:00').toLocaleDateString()}</p>}{job.closing_date&&<p className="small-note">Closing date: {new Date(job.closing_date+'T00:00:00').toLocaleDateString()}</p>}
                <div className="opportunity-card-actions">
                  <a className="button button-primary" href={window.location.pathname+'?opportunity='+encodeURIComponent(job.id)}>Read details on MY SAFA MY WORLD</a>
                  {job.application_url&&<a className="button button-secondary" href={job.application_url} target="_blank" rel="noopener noreferrer">Apply / Open official link ↗</a>}
                  {!job.application_url&&job.application_email&&<a className="button button-secondary" href={'mailto:'+job.application_email}>Apply by email ↗</a>}
                </div>
              </article>)}
              {opportunities.filter(job=>opportunityFilter==='all'||job.opportunity_type===opportunityFilter).length===0&&<p className="small-note">No currently published opportunities in this category. Check again soon.</p>}
            </div>
          </section>
        <section data-section="education" className={activeSection==='education'?'education-panel active-section':'education-panel'} id="education">
          <PublicSectionFeed sectionKey="education" />
          <div className="education-copy"><p className="eyebrow">THE NEXT GENERATION</p><h2>Education is a<br /><em>launchpad.</em></h2><p>Education LEAP supports Grade 9 and Grade 10 learners through subject tutoring, homework support, study material, career guidance and mentorship.</p><p className="education-fees">Grade 9: <strong>R200 per month</strong> · Grade 10: <strong>R300 per month</strong></p><button type="button" className="button button-light" onClick={()=>document.getElementById('education-registration')?.scrollIntoView({behavior:'smooth',block:'start'})}>Register a learner <span>→</span></button><button type="button" className="button button-light" onClick={()=>navigator.clipboard?.writeText(window.location.origin+window.location.pathname+'?section=education')}>Copy Education LEAP share link ↗</button></div>
          <div className="education-stats"><div><strong>09</strong><span>GRADE 9</span></div><div><strong>10</strong><span>GRADE 10</span></div><p>Learn with purpose.<br />Choose your path.</p></div>
          <div className="education-registration" id="education-registration">
            <div className="section-heading"><div><p className="eyebrow">EDUCATION LEAP REGISTRATION</p><h2>Start learning.<br/><em>Build your future.</em></h2></div><p>Parents, guardians or learners can submit this form. A SAFA account is not required to apply.</p></div>
            {formMessage&&<p className="form-feedback" role="status">{formMessage}</p>}
            <form className="application-card education-register-form" onSubmit={submitEducationLearner}>
              <label>Learner full name<input name="learner_name" required minLength={2}/></label>
              <label>Grade<select name="grade" required defaultValue=""><option value="" disabled>Choose grade</option><option value="9">Grade 9 · R200/month</option><option value="10">Grade 10 · R300/month</option></select></label>
              <label>School name<input name="school_name" value={selectedEducationSchool} onChange={e=>setSelectedEducationSchool(e.target.value)} list="education-school-options" required placeholder="Enter learner's school"/></label>
              <datalist id="education-school-options">{educationSchools.map(s=><option key={s.id} value={s.school_name}/>)}</datalist>
              <label>Learner email (optional)<input name="learner_email" type="email"/></label>
              <label>Learner phone (optional)<input name="learner_phone" type="tel"/></label>
              <label>Parent / guardian name<input name="guardian_name" required/></label>
              <label>Parent / guardian phone<input name="guardian_phone" type="tel" required/></label>
              <label>Subjects needing support<input name="subjects" placeholder="Mathematics, Science, English"/></label>
              <label>Additional information<textarea name="message" rows={3}/></label>
              <button className="button button-primary" disabled={formBusy}>Submit learner registration →</button>
              <a className="text-link" href="https://mysafamyworld.github.io/South-African-Future-Assurance/">After registering, visit the main SAFA website ↗</a>
            </form>
            <div className="education-schools"><h3>Participating schools</h3><div className="application-grid">{educationSchools.map(s=><article className="application-card" key={s.id}><h3>{s.school_name}</h3><p>{s.learner_count} learners · Grade 9: {s.grade_9_count} · Grade 10: {s.grade_10_count}</p></article>)}{educationSchools.length===0&&<p className="small-note">The participating school directory will grow as learners register.</p>}</div></div>
          </div>
        </section>
        <section data-section="membership mentor culture events" className={['membership','mentor','culture','events'].includes(activeSection)?'simple-sections section-wrap active-section':'simple-sections section-wrap'} id="membership">
          <PublicSectionFeed sectionKey="membership" />
          <PublicSectionFeed sectionKey="mentor" />
          <PublicSectionFeed sectionKey="culture" />
          <PublicSectionFeed sectionKey="events" /><div className="section-kicker">GET INVOLVED <span>03</span></div><div className="involvement-grid"><div><p className="eyebrow blue">YOUR PLACE IN SAFA</p><h2>Be part of<br /><em>the future.</em></h2><p>Membership is an opportunity to connect, participate and contribute to a growing community of people who believe in creating positive change.</p><button className="button button-primary" onClick={()=>openAuth('register')}>Join SAFA <span>→</span></button></div><div className="involvement-list"><a id="mentor" href="#contact"><span>01</span><strong>Your Mentor</strong><span>↗</span></a><a id="league" href="#league-table"><span>02</span><strong>U13 & U15 Development League</strong><span>↗</span></a><a id="culture" href="#contact"><span>03</span><strong>Arts, Culture & Events</strong><span>↗</span></a><a id="events" href="#contact"><span>04</span><strong>Events Calendar</strong><span>↗</span></a><a href="#contact"><span>05</span><strong>SAFA Publications</strong><span>↗</span></a><a href="#contact"><span>06</span><strong>Partnerships & Sponsorships</strong><span>↗</span></a></div></div></section>
        <section data-section="league" className={activeSection==='league'?'section-wrap league-public active-section':'section-wrap league-public'} id="league-table">
          <PublicSectionFeed sectionKey="league" />
          <div className="section-kicker">SAFA DEVELOPMENT LEAGUE <span>03</span></div>
          <button type="button" className="button button-primary" onClick={()=>navigator.clipboard?.writeText(window.location.origin+window.location.pathname+'?section=league')}>Copy Development League share link ↗</button>
          <div className="section-heading"><div><p className="eyebrow blue">U13 & U15 FOOTBALL</p><h2>Clubs. Teams.<br /><em>Future champions.</em></h2></div><p>Standings update from recorded match results: 3 points for a win, 1 for a draw and 0 for a loss. Teams level on points are ordered by goal difference, then goals scored.</p></div>
          <h3>Participating clubs</h3>
          <div className="application-grid">{leagueClubs.map(club=><article className="application-card" key={club.id}>{club.logo_path&&<img src={club.logo_path} alt={club.club_name+' logo'} style={{maxWidth:96,maxHeight:96,objectFit:'contain'}}/>}<h3>{club.club_name}</h3><p>{club.municipality || ''}{club.province ? ', '+club.province : ''}</p><p>U13 players: {club.u13_players} · U15 players: {club.u15_players}</p></article>)}{leagueClubs.length===0&&<p>Approved participating clubs will appear here.</p>}</div>
          <h3>League standings</h3>
          {(['U13','U15'] as const).map(div=><div className="application-card" key={div}><h3>{div} table</h3><div className="table-scroll"><table><thead><tr><th>Club</th><th>MP</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th></tr></thead><tbody>{leagueStandings.filter(x=>x.division===div).map(x=><tr key={x.club_id}><td>{x.club_name}</td><td>{x.played}</td><td>{x.won}</td><td>{x.drawn}</td><td>{x.lost}</td><td>{x.goals_for}</td><td>{x.goals_against}</td><td>{x.goal_difference}</td><td><strong>{x.points}</strong></td></tr>)}</tbody></table></div>{leagueStandings.filter(x=>x.division===div).length===0&&<p>Standings will appear after the first match result is recorded.</p>}</div>)}
          <div className="application-grid"><div className="application-card"><h3>Top goal scorers</h3>{leagueScorers.slice(0,10).map(x=><p key={x.player_id}>{x.full_name} · {x.club_name} — <strong>{x.goals} goals</strong></p>)}{leagueScorers.length===0&&<p>Player statistics will appear after match results are entered.</p>}</div><div className="application-card"><h3>Most assists</h3>{[...leagueScorers].sort((a,b)=>b.assists-a.assists||b.goals-a.goals).slice(0,10).map(x=><p key={x.player_id}>{x.full_name} · {x.club_name} — <strong>{x.assists} assists</strong></p>)}{leagueScorers.length===0&&<p>Assist statistics will appear after match results are entered.</p>}</div></div>
          <p className="small-note">Register your team here. Players and coaches can be added later after SAFA approves the application and issues the team login.</p>
          <div className="application-card team-registration-card">
            <p className="card-tag">TEAM REGISTRATION · SAFA DEVELOPMENT LEAGUE</p><h3>Register your team</h3>
            {formMessage&&<p className="form-feedback" role="status">{formMessage}</p>}
            {teamApplicationResult&&<div className="team-reference"><strong>{teamApplicationResult.name} registration received</strong><span>Unique payment reference</span><strong className="reference-code">{teamApplicationResult.reference}</strong><p>Use this exact reference when paying into the SAFA account. Keep it safe. Payment is only confirmed after SAFA verifies it.</p></div>}
            <form className="team-form-grid" onSubmit={submitClubApplication}>
              <label>Team / club name<input name="club_name" required minLength={2}/></label>
              <label>Section<select name="section"><option>Football</option><option>Girls Football</option><option>Other Sport</option></select></label>
              <fieldset><legend>Choose divisions (select all that apply)</legend><label><input type="checkbox" name="divisions" value="U13"/> U13</label><label><input type="checkbox" name="divisions" value="U15"/> U15</label></fieldset>
              <label>Registration number (optional)<input name="registration_number"/></label><label>Province<input name="province" required/></label><label>Municipality / area<input name="municipality" required/></label>
              <label>Home ground<input name="home_ground"/></label><label>Team representative<input name="contact_person" required/></label><label>Team email (login email)<input name="contact_email" type="email" required/></label><label>Contact phone<input name="contact_phone" type="tel" required/></label>
              <button className="button button-primary" disabled={formBusy}>Submit team registration →</button>
              <a className="text-link" href="https://mysafamyworld.github.io/South-African-Future-Assurance/">After registering, visit the main SAFA website ↗</a>
            </form>
          </div>
        </section>
        <section data-section="membership" className={activeSection==='membership'?'section-wrap safa-applications active-section':'section-wrap safa-applications'} id="apply">
          <PublicSectionFeed sectionKey="membership" />
          <h3>Education Leap participating schools</h3>
          <div className="application-grid">{educationSchools.map(s=><article className="application-card" key={s.id}><h3>{s.school_name}</h3><p>{s.learner_count} learners · Grade 9: {s.grade_9_count} · Grade 10: {s.grade_10_count}</p><button type="button" className="text-link" onClick={()=>{setSelectedEducationSchool(s.school_name);document.getElementById("apply")?.scrollIntoView({behavior:"smooth"});}}>Choose this school →</button></article>)}{educationSchools.length===0&&<p>Schools will appear here when at least two learners register from the same school.</p>}</div>

          <div className="section-kicker">TAKE THE NEXT STEP <span>04</span></div>
          <div className="section-heading"><div><p className="eyebrow blue">GET CONNECTED</p><h2>Put your plans<br /><em>into motion.</em></h2></div><p>Use the forms below to apply for a programme or contact the SAFA team. Submissions are sent to the SAFA database for follow-up.</p></div>
          {formMessage && <p className="form-feedback" role="status">{formMessage}</p>}
          <div className="member-registration-wrap">
            <div className="section-heading"><div><p className="eyebrow blue">JOIN AFRICAN FUTURE ASSURANCE</p><h2>Become a<br/><em>SAFA member.</em></h2></div><p>Complete your details and choose where you live. You do not need an email address or email verification to submit your membership registration.</p></div>
            <form className="application-card member-registration-form" onSubmit={submitMemberRegistration}>
              <p className="card-tag">NEW MEMBER REGISTRATION</p>
              <label>Full names and surname<input name="full_name" required minLength={3} autoComplete="name" placeholder="Enter your full names"/></label>
              <label>South African ID number<input name="national_id_number" required inputMode="numeric" pattern="[0-9]{13}" minLength={13} maxLength={13} placeholder="13-digit ID number"/></label>
              <label>Cellphone number<input name="cellphone_number" required type="tel" autoComplete="tel" placeholder="e.g. 060 123 4567"/></label>
              <label>Email address (optional)<input name="email" type="email" autoComplete="email" placeholder="Optional — no email verification"/></label>
              <label>Province<select name="province" required value={membershipProvince} onChange={e=>{setMembershipProvince(e.target.value);setMembershipDistrict('');}}><option value="">Choose province</option>{southAfricanProvinces.map(p=><option key={p}>{p}</option>)}</select></label>
              <label>District<select name="district" required value={membershipDistrict} onChange={e=>setMembershipDistrict(e.target.value)} disabled={!membershipProvince}><option value="">Choose district</option>{(southAfricanDistricts[membershipProvince]||[]).map(d=><option key={d}>{d}</option>)}</select></label>
              <label>Municipality<input name="municipality" required list="membership-municipality-options" placeholder="Choose or enter your municipality"/></label>
              <datalist id="membership-municipality-options"><option value="City of Tshwane"/><option value="City of Johannesburg"/><option value="City of Ekurhuleni"/><option value="Mogalakwena"/><option value="Lepelle-Nkumpi"/><option value="Polokwane"/><option value="Greater Letaba"/><option value="Greater Tzaneen"/><option value="Makhado"/><option value="Thulamela"/><option value="Molemole"/><option value="Blouberg"/><option value="Lephalale"/><option value="Modimolle-Mookgophong"/><option value="Thabazimbi"/><option value="Moses Kotane"/><option value="Rustenburg"/><option value="Madibeng"/><option value="Emfuleni"/><option value="Midvaal"/><option value="Lesedi"/><option value="Rand West City"/><option value="Merafong City"/><option value="Mogale City"/><option value="Drakenstein"/><option value="Stellenbosch"/><option value="George"/><option value="Bitou"/><option value="Knysna"/><option value="Nelson Mandela Bay"/><option value="Buffalo City"/><option value="eThekwini"/><option value="Msunduzi"/></datalist>
              <label>Town / village<input name="town_or_village" placeholder="Your town or village"/></label>
              <label>Area / section (optional)<input name="area_or_section" placeholder="Your area, ward or section"/></label>
              <button className="button button-primary" disabled={formBusy}>Register as a SAFA member →</button>
              <p className="small-note">Your ID number and contact details are private and available only to authorised SAFA staff for membership administration. Keep your cellphone number active so SAFA can contact you.</p>
            </form>
          </div>
          {user ? <div className="application-grid">
            <form className="application-card employment-form" onSubmit={submitJobseekerProfile}>
              <p className="card-tag">SAFA EMPLOYMENT DATABASE</p><h3>Build your employment profile</h3>
              <p className="small-note">Choose your province, district, municipality, town and area. Area is optional if it is not available.</p>
              <div className="province-map" aria-label="Select your South African province">
                {southAfricanProvinces.map(province=><button type="button" key={province} className={employmentProvince===province?'province-tile selected':'province-tile'} onClick={()=>{setEmploymentProvince(province);setEmploymentDistrict('');}}>{province}</button>)}
              </div>
              <label>Province<select required value={employmentProvince} onChange={e=>{setEmploymentProvince(e.target.value);setEmploymentDistrict('');}}><option value="">Choose province</option>{southAfricanProvinces.map(p=><option key={p}>{p}</option>)}</select></label>
              <label>District<select required value={employmentDistrict} onChange={e=>setEmploymentDistrict(e.target.value)} disabled={!employmentProvince}><option value="">Choose district</option>{(southAfricanDistricts[employmentProvince]||[]).map(d=><option key={d}>{d}</option>)}</select></label>
              <label>Municipality<input name="municipality" required placeholder="Enter your municipality"/></label>
              <label>Town / village<input name="town" required placeholder="Enter your town or village"/></label>
              <label>Area / section (optional)<input name="area" placeholder="Area, extension or section if available"/></label>
              <label>Full name and surname<input name="full_name" required defaultValue={user?.user_metadata?.full_name||''}/></label>
              <label>Contact phone number<input name="phone" type="tel" required placeholder="e.g. 060 000 0000"/></label>
              <label>Qualifications (separate multiple qualifications with commas)<textarea name="qualifications" rows={3} required placeholder="Grade 12, N6 Business Management, National Diploma in IT"/></label>
              <label>Field of interest<input name="interest" placeholder="Administration, teaching, construction, IT…"/></label>
              <label>Skills (separate with commas)<textarea name="skills" rows={2} placeholder="Computer literacy, customer service, driving…"/></label>
              <label>Years of work experience<input name="years_experience" type="number" min="0" max="60" step="0.5" defaultValue="0"/></label>
              <label>Work experience / achievements<textarea name="experience" rows={3}/></label>
              <label>Upload CV (PDF or Word, maximum 5 MB)<input name="cv_file" type="file" accept=".pdf,.doc,.docx"/></label>
              <label className="consent-row"><input type="checkbox" name="consent" required/> I give SAFA permission to securely store my profile and contact me about relevant jobs, internships and learnerships. My CV is private and only accessible to authorised SAFA staff.</label>
              <button className="button button-primary" disabled={formBusy}>Save employment profile →</button>
            </form>
          </div> : <div className="application-card sign-in-prompt"><p className="card-tag">MEMBER SERVICES</p><h3>Sign in to apply for membership or create your job-seeker profile.</h3><button className="button button-primary" onClick={()=>openAuth('login')}>Member sign in →</button><button className="text-link" onClick={()=>openAuth('register')}>Create a SAFA account</button></div>}



          <div className="application-grid">
            <form className="application-card" onSubmit={e=>submitPublicForm(e,'mentor_requests',v=>({applicant_name:String(v.get('name')),email:String(v.get('email')||''),phone:String(v.get('phone')||''),interests:String(v.get('interests')||''),support_needed:String(v.get('support')||''),user_id:user?.id||null}))}>
              <p className="card-tag">YOUR MENTOR</p><h3>Request a mentor</h3>
              <label>Full name<input name="name" required/></label><label>Email<input name="email" type="email"/></label><label>Phone<input name="phone" type="tel"/></label><label>Interests<input name="interests" placeholder="Career, business, education, sport"/></label><label>What guidance do you need?<textarea name="support" rows={3}/></label>
              <button className="button button-primary" disabled={formBusy}>Request a mentor →</button>
            </form>

            <form className="application-card" onSubmit={e=>submitPublicForm(e,'volunteer_applications',v=>({full_name:String(v.get('name')),email:String(v.get('email')||''),phone:String(v.get('phone')||''),area:String(v.get('area')||''),interests:String(v.get('interests')||''),availability:String(v.get('availability')||''),user_id:user?.id||null}))}>
              <p className="card-tag">COMMUNITY & VOLUNTEERING</p><h3>Become a volunteer</h3>
              <label>Full name<input name="name" required/></label><label>Email<input name="email" type="email"/></label><label>Phone<input name="phone" type="tel"/></label><label>Your area / community<input name="area"/></label><label>How would you like to help?<textarea name="interests" rows={3}/></label><label>Availability<input name="availability" placeholder="Weekends, weekdays, school holidays"/></label>
              <button className="button button-primary" disabled={formBusy}>Apply to volunteer →</button>
            </form>
            <form className="application-card" onSubmit={e=>submitPublicForm(e,'contact_messages',v=>({full_name:String(v.get('name')),email:String(v.get('email')),subject:String(v.get('subject')||''),message:String(v.get('message'))}))}>
              <p className="card-tag">CONTACT SAFA</p><h3>Send us a message</h3>
              <label>Your name<input name="name" required/></label><label>Email<input name="email" type="email" required/></label><label>Subject<input name="subject"/></label><label>Message<textarea name="message" rows={4} required/></label>
              <button className="button button-primary" disabled={formBusy}>Send message →</button>
            </form>
          </div>
        </section>
          <section data-section="partnerships" className={activeSection==='partnerships'?'section-wrap safa-applications safa-partnership-hub active-section':'section-wrap safa-applications safa-partnership-hub'} id="partnerships">
          <PublicSectionFeed sectionKey="partnerships" />
            <div className="section-heading"><div><p className="eyebrow blue">WORK WITH SAFA</p><h2>Partner with us.<br/><em>Invest in futures.</em></h2></div><p>Companies can sponsor SAFA programmes and organisations can join our network to collaborate, support one another and grow under the AFA umbrella.</p></div>
            {formMessage&&<p className="form-feedback" role="status">{formMessage}</p>}
            <h3 className="partner-subheading">Sponsorship opportunities</h3>
            <div className="sponsor-tier-grid">
              <article className="sponsor-tier"><span className="card-tag">EXCLUSIVE · 1 COMPANY</span><h3>Main Sponsor</h3><strong>R100,000 <small>/ year</small></strong><p>Featured as SAFA's Main Partner. Company logo displayed on SAFA flyers, T-shirts and banners. SAFA members can serve as company ambassadors through agreed campaigns.</p></article>
              <article className="sponsor-tier"><span className="card-tag">LIMITED · 2 COMPANIES</span><h3>Semi-Main Sponsor</h3><strong>R60,000 <small>/ year</small></strong><p>Recognised as a Semi-Main Partner with company branding across agreed SAFA partner communications.</p></article>
              <article className="sponsor-tier"><span className="card-tag">LIMITED · 4 COMPANIES</span><h3>Primary Sponsor</h3><strong>R30,000 <small>/ year</small></strong><p>Recognised as a Primary Sponsor and included in SAFA's partner recognition channels.</p></article>
            </div>
            {publicSponsors.length>0&&<div className="public-sponsor-wall"><h3>Our recognised sponsors and main partners</h3><div className="sponsor-logo-grid">{publicSponsors.map(s=><article className="sponsor-logo-card" key={s.id}>{s.logo_path&&<img src={supabase?.storage.from('safa-partner-logos').getPublicUrl(s.logo_path).data.publicUrl} alt={s.organisation_name+' logo'}/>}<strong>{s.organisation_name}</strong><span>{s.sponsor_level.replace('_',' ')} partner</span></article>)}</div></div>}
            {publicOrganisationPartners.length>0&&<div className="public-sponsor-wall"><h3>Organisations in the AFA partnership network</h3><div className="sponsor-logo-grid">{publicOrganisationPartners.map(partner=><article className="sponsor-logo-card" key={partner.id}>{partner.logo_path&&<img src={supabase?.storage.from('safa-partner-logos').getPublicUrl(partner.logo_path).data.publicUrl} alt={partner.organisation_name+' logo'}/>}<strong>{partner.organisation_name}</strong><span>{partner.organisation_type}{partner.province?' · '+partner.province:''}</span></article>)}</div></div>}
            <div className="application-grid partner-forms">
              <form className="application-card" onSubmit={submitSponsorship}>
                <p className="card-tag">COMPANY SPONSORSHIP / DONATION</p><h3>Apply to sponsor SAFA</h3>
                <label>Sponsorship option<select name="sponsor_level" defaultValue="main"><option value="main">Main Sponsor · R100,000 yearly · 1 place</option><option value="semi_main">Semi-Main Sponsor · R60,000 yearly · 2 places</option><option value="primary">Primary Sponsor · R30,000 yearly · 4 places</option><option value="general">General sponsorship · propose your amount</option><option value="donation">Make a donation</option><option value="other">Other support</option></select></label>
                <label>Payment frequency<select name="payment_frequency" defaultValue="yearly"><option value="monthly">Monthly instalments</option><option value="quarterly">Quarterly instalments</option><option value="yearly">Yearly payment</option><option value="once_off">Once-off donation / contribution</option></select></label>
                <label>Proposed annual sponsorship value (general / other)<input name="annual_value" type="number" min="0" step="100" placeholder="Amount in rand"/></label>
                <label>Donation amount (for donations)<input name="donation_amount" type="number" min="1" step="1" placeholder="Amount in rand"/></label>
                <label>Company / organisation name<input name="organisation_name" required/></label><label>Company registration number<input name="registration_number"/></label>
                <label>Contact person<input name="contact_person" required/></label><label>Email<input name="email" type="email" required/></label><label>Phone<input name="phone" type="tel" required/></label><label>Website<input name="website" type="url"/></label>
                <label>Company logo (PNG, JPG, WEBP or SVG; max 5 MB)<input name="company_logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"/></label>
                <label>What would you like to support?<textarea name="contribution" rows={3}/></label>
                <button className="button button-primary" disabled={formBusy}>Submit sponsorship application →</button>
                <p className="small-note">Tier places are reserved while applications are pending or approved. SAFA confirms payment details directly; submitting this form does not mark payment as received.</p>
              </form>
              <form className="application-card" onSubmit={submitOrganisationPartner}>
                <p className="card-tag">ORGANISATIONAL PARTNERSHIP</p><h3>Register your organisation under the AFA umbrella</h3>
                <p className="small-note">Join a network of organisations that work together, assist each other and grow through shared programmes, referrals, resources and opportunities.</p>
                <label>Organisation name<input name="organisation_name" required/></label><label>Organisation type<select name="organisation_type"><option>Non-profit organisation</option><option>Community-based organisation</option><option>Company / business</option><option>School / educational institution</option><option>Co-operative</option><option>Other</option></select></label>
                <label>Registration number (if applicable)<input name="registration_number"/></label><label>Website<input name="website" type="url"/></label>
                <label>Contact person<input name="contact_person" required/></label><label>Email<input name="email" type="email" required/></label><label>Phone<input name="phone" type="tel" required/></label>
                <label>Province<input name="province"/></label><label>Municipality<input name="municipality"/></label>
                <label>Organisation mission / what you do<textarea name="mission" rows={3}/></label>
                <label>Areas for collaboration (comma separated)<input name="collaboration_areas" placeholder="Youth development, education, skills, sport, community safety"/></label>
                <label>What can your organisation offer?<textarea name="support_offered" rows={3}/></label><label>What support or collaboration are you seeking?<textarea name="support_sought" rows={3}/></label>
                <label>Organisation logo (optional)<input name="organisation_logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"/></label>
                <button className="button button-primary" disabled={formBusy}>Submit organisation partnership →</button>
              </form>
            </div>
          </section>
        <section data-section="contact" className={activeSection==='contact'?'section-wrap safa-contact-section active-section':'section-wrap safa-contact-section'} id="contact">
          <PublicSectionFeed sectionKey="contact" />
          <div className="section-heading"><div><p className="eyebrow blue">GET IN TOUCH</p><h2>Contact<br/><em>SAFA.</em></h2></div><p>Connect with African Future Assurance for membership, youth programmes, partnerships, volunteering and community support.</p></div>
          <div className="safa-contact-grid">
            <article className="safa-contact-card safa-contact-social">
              <p className="card-tag">CONNECT WITH US</p><h3>Stay connected</h3>
              <a className="safa-contact-link" href="https://chat.whatsapp.com/Jtgxa7ynTmuLyP4Sf2CKsl" target="_blank" rel="noopener noreferrer"><strong>Join our WhatsApp Community ↗</strong><span>Receive community updates and announcements.</span></a>
              <a className="safa-contact-link" href="https://wa.me/27608990644" target="_blank" rel="noopener noreferrer"><strong>WhatsApp SAFA: 060 899 0644 ↗</strong><span>Send our team a direct WhatsApp message.</span></a>
              <a className="safa-contact-link" href="https://www.facebook.com/africanfutureassuranc" target="_blank" rel="noopener noreferrer"><strong>Facebook: African Future Assurance ↗</strong><span>Follow our page for news and activities.</span></a>
            </article>
            <article className="safa-contact-card">
              <p className="card-tag">OUR LOCATIONS</p><h3>Where to find us</h3>
              <a className="safa-contact-link" href="https://www.google.com/maps/search/?api=1&query=Hammanskraal%2C+Pretoria%2C+Gauteng%2C+South+Africa" target="_blank" rel="noopener noreferrer"><strong>1. Hammanskraal</strong><span>Pretoria, Gauteng, South Africa · Open map ↗</span></a>
              <a className="safa-contact-link" href="https://www.google.com/maps/search/?api=1&query=Zebediela%2C+Limpopo%2C+South+Africa" target="_blank" rel="noopener noreferrer"><strong>2. Zebediela</strong><span>Limpopo, South Africa · Open map ↗</span></a>
              <a className="safa-contact-link" href="https://www.google.com/maps/search/?api=1&query=Dennilton%2C+Limpopo%2C+South+Africa" target="_blank" rel="noopener noreferrer"><strong>3. Dennilton</strong><span>Limpopo, South Africa · Open map ↗</span></a>
              <p className="small-note">These are the locations supplied by SAFA. Contact the team to confirm the exact meeting point before visiting.</p>
            </article>
            <article className="safa-contact-card">
              <p className="card-tag">OFFICER CONTACTS</p><h3>Speak to our team</h3>
              <a className="safa-contact-link" href="tel:+27608990644"><strong>060 899 0644</strong><span>Call SAFA ↗</span></a>
              <a className="safa-contact-link" href="tel:+27796852942"><strong>079 685 2942</strong><span>Call officer ↗</span></a>
              <a className="safa-contact-link" href="tel:+27739515503"><strong>073 951 5503</strong><span>Call officer ↗</span></a>
              <a className="safa-contact-link" href="mailto:myafamyworld@gmail.com"><strong>myafamyworld@gmail.com</strong><span>Email African Future Assurance ↗</span></a>
            </article>
          </div>
          <div className="contact-band safa-contact-cta"><div><p className="eyebrow">LET'S BUILD WHAT'S NEXT</p><h2>Your future has<br/><em>a place here.</em></h2></div><a className="button button-light" href="https://wa.me/27608990644" target="_blank" rel="noopener noreferrer">Contact SAFA on WhatsApp ↗</a></div>
        </section>
      <div className="home-directors-bottom"><PublicDirectors preview /></div>
      </main>
      <footer className="footer"><a className="brand footer-brand" href="#home">{siteSettings.logo_url ? <img className="brand-logo" src={siteSettings.logo_url} alt="SAFA logo" /> : <span className="brand-mark">SAFA</span>}<span className="brand-copy"><strong>SOUTH AFRICAN</strong><small>FUTURE ASSURANCE</small></span></a><p>{siteSettings.footer_message || "We don't predict the future. We create the future."}</p><div className="footer-contact"><span>{siteSettings.registration_number && `NPO / Registration: ${siteSettings.registration_number}`}</span><span>{siteSettings.phone && `Tel: ${siteSettings.phone}`}</span><span>{siteSettings.email}</span><span>{siteSettings.address}</span></div>{siteSettings.show_bank_details && <div className="footer-bank"><strong>Organisation banking details</strong><span>{siteSettings.bank_name}</span><span>{siteSettings.account_name}</span><span>Account: {siteSettings.account_number}</span><span>Branch: {siteSettings.branch_code}</span><span>{siteSettings.account_type}</span></div>}<div className="footer-bottom"><span>© {new Date().getFullYear()} {siteSettings.organisation_name || "South African Future Assurance"}</span><span>MY SAFA MY WORLD</span><button onClick={()=>setView('dashboard')}>Staff access</button><a href="#home">Back to top ↑</a></div></footer>
    </>
  );
}

export default App;
