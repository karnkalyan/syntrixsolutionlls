// ContactPage wired to Prisma/MySQL backend API
import React, { useState } from 'react';
import PageHero from '../components/PageHero';
import { Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';

const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus('idle');
    try {
      await apiRequest('/contacts', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setStatus('success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHero
        title="Contact Us"
        subtitle="We'd love to hear from you. Whether you have a question about our services or want to start a project, get in touch!"
      />
      <section className="py-20 md:py-28 bg-white">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap -mx-4">
            <div className="w-full lg:w-1/2 px-4 mb-12 lg:mb-0">
              <h2 className="text-3xl font-bold text-[#2B2B2B] mb-6">Get In Touch</h2>
              {status === 'success' && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Thank you! Your message has been received. Our team will get back to you shortly.</span>
                </div>
              )}
              {status === 'error' && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  Unable to send message right now. Please try again.
                </div>
              )}
              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your Email"
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg mb-6"
                />
                <textarea
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Your Message"
                  rows={5}
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg mb-6"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#D52036] text-white font-bold py-3 px-6 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
            <div className="w-full lg:w-1/2 px-4 lg:pl-12">
              <h2 className="text-3xl font-bold text-[#2B2B2B] mb-6">Contact Information</h2>
              <div className="space-y-6 mb-8">
                <div className="flex items-start">
                  <MapPin className="h-8 w-8 text-red-500 mr-4 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-lg">Our Address</h4>
                    <p className="text-gray-600">1001 Hensley St Ste H, Richmond, California 94801</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <Mail className="h-8 w-8 text-red-500 mr-4 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-lg">Email Us</h4>
                    <a href="mailto:syntrixsolutionsllc@gmail.com" className="text-gray-600 hover:text-red-500 font-medium">
                      syntrixsolutionsllc@gmail.com
                    </a>
                  </div>
                </div>
                <div className="flex items-start">
                  <Phone className="h-8 w-8 text-red-500 mr-4 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-lg">Call Us</h4>
                    <a href="tel:+15108507000" className="text-gray-600 hover:text-red-500 font-medium">
                      +1 (510) 850-7000
                    </a>
                  </div>
                </div>
              </div>

              {/* 24/7 Helpdesk Graphic Banner */}
              <div className="rounded-2xl overflow-hidden shadow-xl border border-gray-200 bg-gray-50">
                <img
                  src="/6284b9c3-1073-4249-8a30-fb1675b88e49.png"
                  alt="Syntrix Solutions LLC 24/7 Helpdesk Support"
                  className="w-full h-auto object-cover"
                />
                <div className="p-4 bg-white border-t border-gray-100">
                  <p className="text-xs font-bold text-red-500 uppercase tracking-wider">24/7 Dedicated IT Support</p>
                  <p className="text-xs text-gray-600">Our engineers are standing by to assist with your infrastructure needs.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default ContactPage;
