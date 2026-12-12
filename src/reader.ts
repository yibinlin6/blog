const article = document.querySelector('article')!;
const progress = document.querySelector<HTMLElement>('.progress')!;

function readProgress() {
	const end = article.offsetTop + article.offsetHeight - window.innerHeight;
	const amount = end > 0 ? Math.min(1, Math.max(0, scrollY / end)) : 1;
	progress.style.transform = 'scaleX(' + amount + ')';
}
new ResizeObserver(readProgress).observe(article);
window.addEventListener('scroll', readProgress, { passive: true });
window.addEventListener('resize', readProgress);

const smaller = document.querySelector<HTMLButtonElement>('#smaller')!;
const larger = document.querySelector<HTMLButtonElement>('#larger')!;
let offset = 0;
function setSize(value: number) {
	offset = Math.max(-2, Math.min(6, value));
	article.style.setProperty('--offset', offset + 'px');
	smaller.disabled = offset <= -2;
	larger.disabled = offset >= 6;
	try { localStorage.setItem('blog-size', String(offset)); } catch {}
}
try { setSize(Number(localStorage.getItem('blog-size')) || 0); } catch {}
smaller.addEventListener('click', () => setSize(offset - 2));
larger.addEventListener('click', () => setSize(offset + 2));
document.getElementById('reset')!.addEventListener('click', () => setSize(0));

const copy = document.getElementById('copy')!;
const notice = document.querySelector<HTMLOutputElement>('.notice')!;
let timer: number;
copy.addEventListener('click', async () => {
	clearTimeout(timer);
	try {
		await navigator.clipboard.writeText(new URL(location.pathname, location.origin).href);
		copy.classList.add('copied');
		notice.value = '链接已复制';
	} catch {
		notice.value = '请从地址栏复制链接';
	}
	timer = window.setTimeout(() => {
		copy.classList.remove('copied');
		notice.value = '';
	}, 2000);
});

const lightbox = document.querySelector<HTMLDialogElement>('#lightbox')!;
const preview = new Image();
lightbox.append(preview);
lightbox.addEventListener('click', () => lightbox.close());
for (const image of article.querySelectorAll('img')) {
	if (image.closest('a, button')) continue;
	image.tabIndex = 0;
	image.setAttribute('role', 'button');
	image.setAttribute('aria-label', '放大图片 ' + image.alt);
	image.setAttribute('aria-haspopup', 'dialog');
	image.addEventListener('click', () => {
		preview.alt = image.alt;
		preview.src = image.src;
		lightbox.showModal();
	});
	image.addEventListener('keydown', event => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			image.click();
		}
	});
}
