// js/components.js
const components = {
  navbar: `
    <nav class="bg-primary text-white sticky top-0 z-50 shadow-lg">
      <div class="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <a href="../index.html" class="text-2xl font-bold tracking-tight">
          <span class="text-secondary">Olaomegbon</span> Group
        </a>
        <div class="hidden md:flex space-x-6 items-center">
          <a href="../index.html" class="hover:text-secondary transition duration-300">Home</a>
          <div class="relative group">
            <button class="hover:text-secondary transition duration-300 flex items-center gap-1">
              Our Companies
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>
            <div class="absolute left-0 mt-2 w-64 bg-white text-gray-800 rounded-lg shadow-xl hidden group-hover:block border border-gray-100 overflow-hidden">
              <a href="gigantic-tours.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-tours transition-all">
                <div class="font-semibold text-sm">Gigantic Tours & Guide</div>
                <div class="text-xs text-gray-500">Travel & Tourism</div>
              </a>
              <a href="sel-center.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-sel transition-all">
                <div class="font-semibold text-sm">SEL Center</div>
                <div class="text-xs text-gray-500">Education & Training</div>
              </a>
              <a href="amusement-park.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-park transition-all">
                <div class="font-semibold text-sm">Amusement Park & Zoo</div>
                <div class="text-xs text-gray-500">Entertainment & Recreation</div>
              </a>
              <a href="october-libra.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-october transition-all">
                <div class="font-semibold text-sm">October Libra Building</div>
                <div class="text-xs text-gray-500">Real Estate & Property</div>
              </a>
              <a href="olaomegbon-ventures.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-ventures transition-all">
                <div class="font-semibold text-sm">Olaomegbon Ventures</div>
                <div class="text-xs text-gray-500">Investments & Trading</div>
              </a>
              <a href="mainstreet-attorneys.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-attorneys transition-all">
                <div class="font-semibold text-sm">Mainstreet Attorneys</div>
                <div class="text-xs text-gray-500">Legal Services</div>
              </a>
            </div>
          </div>
          <a href="../about.html" class="hover:text-secondary transition duration-300">About</a>
          <a href="../contact.html" class="hover:text-secondary transition duration-300">Contact</a>
        </div>
        <button id="mobile-menu-btn" class="md:hidden text-2xl">☰</button>
      </div>
      <!-- Mobile Menu -->
      <div id="mobile-menu" class="hidden md:hidden bg-primary border-t border-gray-700">
        <a href="../index.html" class="block px-4 py-3 hover:bg-gray-800">Home</a>
        <a href="gigantic-tours.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Gigantic Tours</a>
        <a href="sel-center.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">SEL Center</a>
        <a href="amusement-park.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Amusement Park</a>
        <a href="october-libra.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">October Libra</a>
        <a href="olaomegbon-ventures.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Ventures</a>
        <a href="mainstreet-attorneys.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Attorneys</a>
        <a href="../about.html" class="block px-4 py-3 hover:bg-gray-800">About</a>
        <a href="../contact.html" class="block px-4 py-3 hover:bg-gray-800">Contact</a>
      </div>
    </nav>
  `,

  navbar_home: `
    <nav class="bg-primary text-white sticky top-0 z-50 shadow-lg">
      <div class="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <a href="index.html" class="text-2xl font-bold tracking-tight">
          <span class="text-secondary">Olaomegbon</span> Group
        </a>
        <div class="hidden md:flex space-x-6 items-center">
          <a href="index.html" class="hover:text-secondary transition duration-300">Home</a>
          <div class="relative group">
            <button class="hover:text-secondary transition duration-300 flex items-center gap-1">
              Our Companies
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>
            <div class="absolute left-0 mt-2 w-64 bg-white text-gray-800 rounded-lg shadow-xl hidden group-hover:block border border-gray-100 overflow-hidden">
              <a href="companies/gigantic-tours.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-tours transition-all">
                <div class="font-semibold text-sm">Gigantic Tours & Guide</div>
                <div class="text-xs text-gray-500">Travel & Tourism</div>
              </a>
              <a href="companies/sel-center.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-sel transition-all">
                <div class="font-semibold text-sm">SEL Center</div>
                <div class="text-xs text-gray-500">Education & Training</div>
              </a>
              <a href="companies/amusement-park.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-park transition-all">
                <div class="font-semibold text-sm">Amusement Park & Zoo</div>
                <div class="text-xs text-gray-500">Entertainment & Recreation</div>
              </a>
              <a href="companies/october-libra.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-october transition-all">
                <div class="font-semibold text-sm">October Libra Building</div>
                <div class="text-xs text-gray-500">Real Estate & Property</div>
              </a>
              <a href="companies/olaomegbon-ventures.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-ventures transition-all">
                <div class="font-semibold text-sm">Olaomegbon Ventures</div>
                <div class="text-xs text-gray-500">Investments & Trading</div>
              </a>
              <a href="companies/mainstreet-attorneys.html" class="block px-4 py-3 hover:bg-gray-50 border-l-4 border-transparent hover:border-subsidiary-attorneys transition-all">
                <div class="font-semibold text-sm">Mainstreet Attorneys</div>
                <div class="text-xs text-gray-500">Legal Services</div>
              </a>
            </div>
          </div>
          <a href="about.html" class="hover:text-secondary transition duration-300">About</a>
          <a href="contact.html" class="hover:text-secondary transition duration-300">Contact</a>
        </div>
        <button id="mobile-menu-btn" class="md:hidden text-2xl">☰</button>
      </div>
      <!-- Mobile Menu -->
      <div id="mobile-menu" class="hidden md:hidden bg-primary border-t border-gray-700">
        <a href="index.html" class="block px-4 py-3 hover:bg-gray-800">Home</a>
        <a href="companies/gigantic-tours.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Gigantic Tours</a>
        <a href="companies/sel-center.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">SEL Center</a>
        <a href="companies/amusement-park.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Amusement Park</a>
        <a href="companies/october-libra.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">October Libra</a>
        <a href="companies/olaomegbon-ventures.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Ventures</a>
        <a href="companies/mainstreet-attorneys.html" class="block px-4 py-3 hover:bg-gray-800 pl-8 text-sm">Attorneys</a>
        <a href="about.html" class="block px-4 py-3 hover:bg-gray-800">About</a>
        <a href="contact.html" class="block px-4 py-3 hover:bg-gray-800">Contact</a>
      </div>
    </nav>
  `,

  footer: `
    <footer class="bg-primary text-white">
      <div class="max-w-7xl mx-auto px-4 py-16 grid md:grid-cols-4 gap-8">
        <div>
          <h3 class="text-xl font-bold mb-4"><span class="text-secondary">Olaomegbon</span> Group</h3>
          <p class="text-gray-400 text-sm leading-relaxed">A diversified conglomerate delivering excellence across tourism, education, entertainment, real estate, investments, and professional services in Nigeria.</p>
        </div>
        <div>
          <h4 class="font-semibold mb-4 text-secondary">Our Companies</h4>
          <ul class="space-y-2 text-gray-400 text-sm">
            <li><a href="companies/gigantic-tours.html" class="hover:text-white transition">Gigantic Tours & Guide</a></li>
            <li><a href="companies/sel-center.html" class="hover:text-white transition">SEL Center</a></li>
            <li><a href="companies/amusement-park.html" class="hover:text-white transition">Amusement Park & Zoo</a></li>
            <li><a href="companies/october-libra.html" class="hover:text-white transition">October Libra Building</a></li>
            <li><a href="companies/olaomegbon-ventures.html" class="hover:text-white transition">Olaomegbon Ventures</a></li>
            <li><a href="companies/mainstreet-attorneys.html" class="hover:text-white transition">Mainstreet Attorneys</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-semibold mb-4 text-secondary">Quick Links</h4>
          <ul class="space-y-2 text-gray-400 text-sm">
            <li><a href="about.html" class="hover:text-white transition">About Us</a></li>
            <li><a href="contact.html" class="hover:text-white transition">Contact</a></li>
            <li><a href="#" class="hover:text-white transition">Careers</a></li>
            <li><a href="#" class="hover:text-white transition">News & Media</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-semibold mb-4 text-secondary">Contact</h4>
          <div class="space-y-3 text-gray-400 text-sm">
            <p class="flex items-start gap-2">
              <svg class="w-5 h-5 mt-0.5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
              <span>Nigeria</span>
            </p>
            <p class="flex items-start gap-2">
              <svg class="w-5 h-5 mt-0.5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
              <span>info@olaomegbongroup.com</span>
            </p>
            <p class="flex items-start gap-2">
              <svg class="w-5 h-5 mt-0.5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
              <span>+234 XXX XXX XXXX</span>
            </p>
          </div>
        </div>
      </div>
      <div class="border-t border-gray-800">
        <div class="max-w-7xl mx-auto px-4 py-6 flex flex-col md:flex-row justify-between items-center text-sm text-gray-500">
          <p>© 2026 Olaomegbon Group. All rights reserved.</p>
          <div class="flex gap-4 mt-4 md:mt-0">
            <a href="#" class="hover:text-white transition">Privacy Policy</a>
            <a href="#" class="hover:text-white transition">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  `,

  footer_subsidiary: `
    <footer class="bg-primary text-white">
      <div class="max-w-7xl mx-auto px-4 py-16 grid md:grid-cols-4 gap-8">
        <div>
          <h3 class="text-xl font-bold mb-4"><span class="text-secondary">Olaomegbon</span> Group</h3>
          <p class="text-gray-400 text-sm leading-relaxed">A diversified conglomerate delivering excellence across tourism, education, entertainment, real estate, investments, and professional services in Nigeria.</p>
        </div>
        <div>
          <h4 class="font-semibold mb-4 text-secondary">Our Companies</h4>
          <ul class="space-y-2 text-gray-400 text-sm">
            <li><a href="gigantic-tours.html" class="hover:text-white transition">Gigantic Tours & Guide</a></li>
            <li><a href="sel-center.html" class="hover:text-white transition">SEL Center</a></li>
            <li><a href="amusement-park.html" class="hover:text-white transition">Amusement Park & Zoo</a></li>
            <li><a href="october-libra.html" class="hover:text-white transition">October Libra Building</a></li>
            <li><a href="olaomegbon-ventures.html" class="hover:text-white transition">Olaomegbon Ventures</a></li>
            <li><a href="mainstreet-attorneys.html" class="hover:text-white transition">Mainstreet Attorneys</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-semibold mb-4 text-secondary">Quick Links</h4>
          <ul class="space-y-2 text-gray-400 text-sm">
            <li><a href="../about.html" class="hover:text-white transition">About Us</a></li>
            <li><a href="../contact.html" class="hover:text-white transition">Contact</a></li>
            <li><a href="#" class="hover:text-white transition">Careers</a></li>
            <li><a href="#" class="hover:text-white transition">News & Media</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-semibold mb-4 text-secondary">Contact</h4>
          <div class="space-y-3 text-gray-400 text-sm">
            <p class="flex items-start gap-2">
              <svg class="w-5 h-5 mt-0.5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
              <span>Nigeria</span>
            </p>
            <p class="flex items-start gap-2">
              <svg class="w-5 h-5 mt-0.5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
              <span>info@olaomegbongroup.com</span>
            </p>
            <p class="flex items-start gap-2">
              <svg class="w-5 h-5 mt-0.5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
              <span>+234 XXX XXX XXXX</span>
            </p>
          </div>
        </div>
      </div>
      <div class="border-t border-gray-800">
        <div class="max-w-7xl mx-auto px-4 py-6 flex flex-col md:flex-row justify-between items-center text-sm text-gray-500">
          <p>© 2026 Olaomegbon Group. All rights reserved.</p>
          <div class="flex gap-4 mt-4 md:mt-0">
            <a href="#" class="hover:text-white transition">Privacy Policy</a>
            <a href="#" class="hover:text-white transition">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  `
};

function injectComponents() {
  document.querySelectorAll('[data-component]').forEach(el => {
    const name = el.getAttribute('data-component');
    if (components[name]) el.innerHTML = components[name];
  });

  // Mobile menu toggle
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }
}

document.addEventListener('DOMContentLoaded', injectComponents);
