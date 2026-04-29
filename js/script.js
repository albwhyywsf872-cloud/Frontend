/* ----------------------------------------------------------------
    ملف JavaScript الرئيسي - Blood Buddies
    يحتوي على تفعيل المكتبات والأنيميشن + منطق البحث (Donors)
----------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    
    // 1. تفعيل مكتبة AOS (Animate On Scroll)
    if (window.AOS) {
        AOS.init({
            duration: 800,
            easing: 'ease-in-out',
            once: true,
            mirror: false
        });
    }

    // 2. تفعيل مكتبة GLightbox
    if (window.GLightbox) {
        GLightbox({
            selector: '.glightbox',
            touchNavigation: true,
            loop: true,
            autoplayVideos: true
        });
    }

    // 3. تفعيل سلايدر آراء العملاء
    if (window.Swiper && document.querySelector(".testimonialSwiper")) {
        new Swiper(".testimonialSwiper", {
            slidesPerView: 1,
            spaceBetween: 30,
            loop: true,
            speed: 1000,
            autoplay: { delay: 5000, disableOnInteraction: false },
            pagination: { el: ".swiper-pagination", clickable: true },
            breakpoints: { 768: { slidesPerView: 2 } }
        });
    }

    // 4. تفعيل سلايدر الحملات
    if (window.Swiper && document.querySelector(".campaignSwiper")) {
        new Swiper(".campaignSwiper", {
            slidesPerView: 1,
            spaceBetween: 30,
            loop: true,
            speed: 800,
            autoplay: { delay: 4000, disableOnInteraction: false },
            pagination: { el: ".swiper-pagination", clickable: true },
            breakpoints: {
                640: { slidesPerView: 1 },
                768: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
            },
        });
    }

    // 5. عداد الأرقام
    const counters = document.querySelectorAll('.counter');
    const speed = 200;
    const animateCounters = () => {
        counters.forEach(counter => {
            const updateCount = () => {
                const target = +counter.getAttribute('data-target');
                const count = +counter.innerText;
                const inc = target / speed;
                if (count < target) {
                    counter.innerText = Math.ceil(count + inc);
                    setTimeout(updateCount, 20);
                } else {
                    counter.innerText = target;
                }
            };
            updateCount();
        });
    };
    let counterSection = document.querySelector("#counter-section");
    if (counterSection) {
        let options = { rootMargin: '0px', threshold: 0.5 };
        let observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounters();
                    observer.unobserve(entry.target);
                }
            });
        }, options);
        observer.observe(counterSection);
    }

    // 6. تأثير الناف بار
    window.addEventListener('scroll', function() {
        const navbar = document.querySelector('.navbar');
        if (!navbar) return;
        if (window.scrollY > 50) {
            navbar.classList.add('shadow');
        } else {
            navbar.classList.remove('shadow');
        }
    });

    // 7. التعامل مع فورم طلب الدم (Request Blood)
    const requestForm = document.querySelector('.legacy-static-request-form'); 
    if (requestForm) {
        requestForm.addEventListener('submit', function(e) {
            /* [BACKEND NOTE]: 
               This is a static success message.
               Connect this form to API endpoint (e.g., POST /api/requests/create).
            */
            e.preventDefault();
            alert('Your request has been submitted successfully!');
            this.reset();
        });
    }

    document.querySelectorAll('form.newsletter-form').forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            alert('Thanks for subscribing!');
            this.reset();
        });
    });

    const chatForm = document.querySelector('form.chat-input-wrapper');
    if (chatForm) {
        chatForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const input = this.querySelector('input');
            const message = input?.value.trim();
            const chatBody = document.getElementById('chatBody');
            if (!message || !chatBody) return;

            const bubble = document.createElement('div');
            bubble.className = 'message-bubble msg-sent';
            bubble.textContent = message;

            const time = document.createElement('span');
            time.className = 'msg-time';
            time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            bubble.appendChild(time);

            chatBody.appendChild(bubble);
            chatBody.scrollTop = chatBody.scrollHeight;
            this.reset();
        });
    }

    document.querySelectorAll('form:not([data-api-form]):not(#searchForm):not(.newsletter-form):not(.chat-input-wrapper)').forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            alert('Submitted successfully.');
            this.reset();
        });
    });

    // 8. تفاعلية قسم طرق التبرع
    const methodItems = document.querySelectorAll('.method-item');
    if (methodItems.length > 0) {
        methodItems.forEach(item => {
            item.addEventListener('click', function() {
                methodItems.forEach(el => el.classList.remove('active'));
                this.classList.add('active');
            });
        });
    }

    // 9. سلايدر الرعاة
    if (window.Swiper && document.querySelector(".sponsorsSwiper")) {
        new Swiper(".sponsorsSwiper", {
            slidesPerView: 2,
            spaceBetween: 30,
            loop: true,
            speed: 1000,
            autoplay: { delay: 3000, disableOnInteraction: false },
            breakpoints: {
                480: { slidesPerView: 3 },
                768: { slidesPerView: 4 },
                1024: { slidesPerView: 6 },
            },
        });
    }

    /* ----------------------------------------------------------------
       10. نظام البحث والفلترة (DONOR SEARCH SYSTEM)
    ----------------------------------------------------------------- */
    
    const donorsData = [];

    const donorGrid = document.getElementById('donorGrid');
    const searchForm = document.getElementById('searchForm');
    const donorSearchHandledElsewhere = Boolean(document.querySelector('script[src*="reuest-search.js"]'));

    function renderDonors(donors) {
        if (!donorGrid) return; 
        
        donorGrid.innerHTML = ''; 

        if (donors.length === 0) {
            donorGrid.innerHTML = `
                <div class="col-12 text-center text-muted py-5">
                    <i class="fa-solid fa-face-frown fa-3x mb-3"></i>
                    <h3>No donors found matching your criteria.</h3>
                    <p>Try changing your search filter.</p>
                </div>`;
            return;
        }

        donors.forEach(donor => {
            const donorCard = `
                <div class="col-lg-3 col-md-6" data-aos="fade-up">
                    <div class="card h-100 border-0 shadow-sm text-center p-3">
                        <div class="position-relative mx-auto mb-3" style="width: 100px; height: 100px;">
                            <img src="${donor.img}" class="rounded-circle w-100 h-100 object-fit-cover" alt="${donor.name}">
                            <span class="position-absolute bottom-0 end-0 bg-theme text-white badge rounded-circle p-2 border border-2 border-white">${donor.group}</span>
                        </div>
                        <h5 class="fw-bold mb-1">${donor.name}</h5>
                        <p class="text-muted small mb-2"><i class="fa-solid fa-location-dot me-1"></i> ${donor.city}, ${donor.country}</p>
                        <div class="d-grid">
                            <a href="contact.html" class="btn btn-outline-dark btn-sm">Contact Donor</a>
                        </div>
                    </div>
                </div>
            `;
            donorGrid.innerHTML += donorCard;
        });
    }

    // تشغيل الدالة عند فتح الصفحة
    if (donorGrid && !donorSearchHandledElsewhere) {
        renderDonors(donorsData);
    }

    // تشغيل الفلترة عند الضغط على زر البحث
    if (searchForm && !donorSearchHandledElsewhere) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const selectedGroup = document.getElementById('bloodGroup').value;
            const selectedCountry = document.getElementById('country').value;
            const selectedCity = document.getElementById('city').value;

            const filteredDonors = donorsData.filter(donor => {
                const matchGroup = selectedGroup === 'all' || donor.group === selectedGroup;
                const matchCountry = selectedCountry === 'all' || donor.country === selectedCountry;
                const matchCity = selectedCity === 'all' || donor.city === selectedCity;
                return matchGroup && matchCountry && matchCity;
            });

            renderDonors(filteredDonors);
        });
    }
});
