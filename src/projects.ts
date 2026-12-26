const projects = [
  {
    name: 'AgentTrace',
    summary: 'Where did my AI assistant go wrong?',
    demo: 'https://agenttrace-dj33.onrender.com/',
    repo: 'SachitBabbar07/AgentTrace',
    image: 'trace',
    extra: {
      labels: ['Trace inspector', 'Evaluation'],
      src: 'evaluations',
      // Each frame is centred on a real region of the saved screenshot, in source pixels.
      width: 1440,
      height: 1000,
      tour: [
        {
          x: 685,
          y: 240,
          span: 352,
          text: 'This support request finished in 875 ms. AgentTrace recorded six spans, one for each part of the trace.',
        },
        {
          x: 1185,
          y: 458,
          span: 492,
          text: 'The vector search inside retrieval took 112 ms. The inspector also records the collection it searched.',
        },
        {
          x: 735,
          y: 579,
          span: 424,
          text: 'Generating the answer took 467 ms, the longest child span. I’d compare that step across similar requests first.',
        },
      ],
      text: 'The evaluator checks each claim against the supplied document and points to the evidence for its verdict.',
    },
    caption:
      'A synthetic support request in the live demo. The waterfall separates retrieval time from model and tool calls.',
    method:
      'A wrong answer can start with a perfectly good model reading the wrong document. I built a Python SDK and an OpenTelemetry endpoint to capture each step of a request. In the trace inspector, a developer can follow the request, see the evidence the model received, and rerun an evaluation after a change.',
    resultTitle: 'Six more correct decisions',
    result:
      'I tested two versions of the groundedness evaluator on the same 28 held-out synthetic examples. Agreement with the reference labels rose from 16 to 22 cases, including cases where the evaluator correctly declined to judge. The six remaining disagreements give me the next set of failures to investigate.',
    stack: 'Python, FastAPI, OpenTelemetry, PostgreSQL, TypeScript, React, Docker',
  },
  {
    name: 'SkyLens',
    summary: 'How much should a flight across India cost?',
    demo: 'https://skylens-indian-airfare.onrender.com/',
    repo: 'SachitBabbar07/skylens-indian-airfare-intelligence',
    image: 'airfare',
    extra: {
      labels: ['Flight search', 'Research'],
      src: 'routes',
      width: 1351,
      height: 1121,
      tour: [
        {
          x: 425,
          y: 525,
          span: 651,
          text: 'This saved search is for one economy traveller flying from New Delhi to Mumbai on 12 December 2026.',
        },
        {
          x: 1045,
          y: 919,
          span: 457,
          text: 'SkyLens found 15 comparable nonstop itineraries. Eight or more matches are enough to show a range.',
        },
        {
          x: 321,
          y: 923,
          span: 521,
          text: 'The middle half of fares ran from ₹8,251 to ₹8,720. The median was ₹8,580. These are historical estimates.',
        },
      ],
      text: 'The research view shows how many historical observations support a route and cabin combination.',
    },
    caption:
      'A sample Delhi to Mumbai search. The estimate includes the number of matching itineraries.',
    method:
      'A nonstop ticket and a flight with a long layover can share the same endpoints and have very different prices. I built a search across 165 Indian airport codes that groups comparable itineraries, removes duplicates and estimates the cost for the entire travelling party.',
    resultTitle: 'When to show a range',
    result:
      'SkyLens shows the middle half of sampled fares when it finds at least eight matches. With less data it gives a median and flags the small sample. Historical CatBoost predictions and SHAP explanations live in a separate research view because I couldn’t verify their accuracy against today’s checkout prices.',
    stack: 'React, TypeScript, Python, FastAPI, pandas, CatBoost, SHAP',
  },
  {
    name: 'VisionInspect',
    summary: 'Can a model find a crack it’s never seen?',
    demo: 'https://visioninspect.streamlit.app/',
    repo: 'RajatBhardwaj2006/VisionInspect-Industrial-Defect-Detection-',
    image: 'bottle',
    caption:
      'The model highlights an unusual region on a damaged bottle rim. Red indicates a larger departure from the normal samples.',
    method:
      'On a production line, intact components are much easier to collect than examples of every possible defect. For this team project, I used a pretrained ResNet-18 to extract features at multiple scales. PatchCore compares each patch against a compact bank of features from defect-free parts.',
    resultTitle: 'Finding a defect and locating it',
    result:
      'On the MVTec AD bottle test set of 83 images, the pipeline reached 0.9929 image-level AUROC and a pixel-level F1 score of 0.6996. At the chosen threshold, it flagged 60 of 63 defective bottles and raised six false alarms among 20 intact ones. That trade-off matters when every alert costs an inspection.',
    stack: 'Python, PyTorch, ResNet-18, PatchCore, OpenCV, scikit-learn',
  },
]

export function initProjects() {
  const list = document.querySelectorAll<HTMLButtonElement>('.project')
  const print = document.querySelector<HTMLButtonElement>('.print')!
  const images = print.querySelectorAll<HTMLImageElement>(':scope > img')
  const engravings = print.querySelectorAll('.engraving > g')
  // Start the trace when the illustration enters the viewport, even on the first visit.
  new IntersectionObserver(
    ([entry]) => {
      print.classList.toggle('in-frame', entry.intersectionRatio >= 0.25)
    },
    { threshold: 0.25 },
  ).observe(print)
  const switches = document.querySelectorAll<HTMLButtonElement>('.plate-switch button')
  const product = print.querySelector<HTMLElement>('.product')!
  const count = projects.length
  let showScreens = false
  const dialog = document.querySelector<HTMLDialogElement>('#case-study')!
  const arrow = '<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>'
  let selected = 0

  function select(index: number) {
    selected = index
    list.forEach((el, i) => {
      el.classList.toggle('active', i === index)
      images[i].classList.toggle('active', i === index)
      engravings[i].classList.toggle('active', !showScreens && i === index)
    })
    const project = projects[index]
    print.setAttribute('aria-label', 'View project — ' + project.name)
    print.setAttribute('aria-description', showScreens ? project.caption : images[index].alt)
    document.querySelector('#plate-number')!.textContent = '0' + (index + 1) + ' / 03'
    if (showScreens) {
      const img = new Image()
      img.src = '/work/' + project.image + '.webp'
      img.alt = project.name + ' preview'
      product.replaceChildren(img)
    }
  }
  select(0)
  switches.forEach((button, index) =>
    button.addEventListener('click', () => {
      showScreens = index === 1
      switches.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
      product.hidden = !showScreens
      select(selected)
    }),
  )
  const step = (dir: number) => select((selected + dir + count) % count)
  document
    .querySelectorAll('.plate-step button')
    .forEach((button, i) => button.addEventListener('click', () => step(i ? 1 : -1)))
  print.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      step(e.key === 'ArrowRight' ? 1 : -1)
    }
  })
  print.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    const rect = print.getBoundingClientRect()
    print.style.setProperty('--dx', ((e.clientX - rect.left) / rect.width - 0.5) * -16 + 'px')
    print.style.setProperty('--dy', ((e.clientY - rect.top) / rect.height - 0.5) * -12 + 'px')
  })

  function open(index: number) {
    select(index)
    const project = projects[index]
    dialog.querySelector('#case-index')!.setAttribute('aria-live', 'polite')
    dialog.querySelector('#case-index')!.textContent = 'Project 0' + (index + 1) + ' / 03'
    dialog.querySelector('#case-body')!.innerHTML = `
      <div class="case-intro"><h2 id="case-name">${project.name}<span>.</span></h2>
      <p class="case-summary">${project.summary}</p>
      <div class="case-links">
        <a class="pill primary" href="${project.demo}" target="_blank" rel="noopener noreferrer">Hosted demo ${arrow}</a>
        <a class="line-link" href="https://github.com/${project.repo}" target="_blank" rel="noopener noreferrer">Source code ${arrow}</a>
      </div>
      <small class="availability">${project.extra ? 'The walkthrough uses saved screenshots, even if the demo is offline.' : 'Drag the divider to inspect a sample from our test set.'}</small></div>
      <figure class="case-figure">
        ${
          project.extra
            ? `
          <div class="case-tools"><div class="screen-options" role="group" aria-label="Product screenshots">
            <button aria-pressed="true">${project.extra.labels[0]}</button>
            <button aria-pressed="false">${project.extra.labels[1]}</button>
          </div><button aria-pressed="false" class="tour-btn">Walkthrough</button></div>
          <div class="walkthrough" hidden>
            <div class="tour-view"></div>
            <div class="tour-footer"><button class="prev" aria-label="Previous step">←</button><span class="mono" aria-live="polite"></span><button class="next" aria-label="Next step">→</button></div>
          </div>
          <div class="zoom-area"><button class="zoom" aria-label="Enlarge screenshot" aria-pressed="false"><img src="/work/${project.image}.webp" alt="${project.name} ${project.extra.labels[0]}" /><span><svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3-3v6"/></svg></span></button></div>
          <figcaption aria-live="polite">${project.caption}</figcaption>
        `
            : `
          <div class="compare">
            <img src="/work/input.webp" alt="Damaged glass on the right of the bottle rim" />
            <img class="result" src="/work/bottle.webp" alt="Heatmap over the damaged rim" />
            <span class="splitter" aria-hidden="true"></span>
            <input type="range" min="0" max="100" value="45" aria-label="Reveal original bottle image" />
          </div>
          <figcaption>Drag the divider to compare the original with the heatmap. ${project.caption}
            <small>Sample from <a href="https://www.mvtec.com/research-teaching/datasets/mvtec-ad" target="_blank" rel="noopener noreferrer">MVTec AD</a>. Original and VisionInspect overlay under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>.</small>
          </figcaption>
        `
        }
      </figure>
      <div class="case-story"><h3>How it works</h3>
      <p class="case-description">${project.method}</p>
      <h3>${project.resultTitle}</h3>
      <p class="case-description">${project.result}</p>
      <p class="mono stack">${project.stack}</p></div>`
    const slider = dialog.querySelector<HTMLInputElement>('.compare input')
    slider?.addEventListener('input', () => {
      slider.parentElement!.style.setProperty('--split', slider.value + '%')
      slider.setAttribute('aria-valuetext', slider.value + '% original')
    })
    const zoom = dialog.querySelector<HTMLButtonElement>('.zoom')
    const resetZoom = (expanded: boolean) => {
      if (!zoom) return
      zoom.setAttribute('aria-pressed', String(expanded))
      zoom.setAttribute('aria-label', expanded ? 'Shrink screenshot' : 'Enlarge screenshot')
      zoom.parentElement!.scrollTo(0, 0)
    }
    zoom?.addEventListener('click', (e) => {
      const expanding = zoom.getAttribute('aria-pressed') === 'false'
      const rect = zoom.getBoundingClientRect()
      const x = e.detail ? (e.clientX - rect.left) / rect.width : 0
      const y = e.detail ? (e.clientY - rect.top) / rect.height : 0
      resetZoom(expanding)
      if (expanding) {
        const pane = zoom.parentElement!
        pane.scrollTo(
          pane.scrollWidth * x - pane.clientWidth / 2,
          pane.scrollHeight * y - pane.clientHeight / 2,
        )
      }
    })
    zoom?.addEventListener('keydown', (e) => {
      const axis: Record<string, number[]> = {
        ArrowLeft: [-80, 0],
        ArrowRight: [80, 0],
        ArrowUp: [0, -80],
        ArrowDown: [0, 80],
      }
      if (!axis[e.key] || zoom.getAttribute('aria-pressed') !== 'true') return
      e.preventDefault()
      zoom.parentElement!.scrollBy(axis[e.key][0], axis[e.key][1])
    })
    const tourToggle = dialog.querySelector<HTMLButtonElement>('.tour-btn')
    const tour = dialog.querySelector<HTMLElement>('.walkthrough')!
    const tabs = dialog.querySelectorAll<HTMLButtonElement>('.screen-options button')
    if (tourToggle && project.extra) {
      const extra = project.extra
      const previous = tour.querySelector<HTMLButtonElement>('.prev')!
      const next = tour.querySelector<HTMLButtonElement>('.next')!
      const screen = zoom!.querySelector('img')!
      let stage = 0
      function showStep(i: number) {
        stage = i
        const step = extra.tour[stage]
        const scale = extra.width / step.span
        screen.style.width = 100 * scale + '%'
        screen.style.transform =
          'translate(' + (-step.x / extra.width) * 100 + '%,' + (-step.y / extra.height) * 100 + '%)'
        tour.querySelector('span')!.textContent = 'Step ' + (i + 1) + ' / ' + extra.tour.length
        dialog.querySelector('figcaption')!.textContent = step.text
        previous.disabled = stage === 0
        next.textContent = stage === extra.tour.length - 1 ? 'Done' : '→'
        next.setAttribute('aria-label', stage === extra.tour.length - 1 ? 'Done' : 'Next step')
      }
      tourToggle.addEventListener('click', () => {
        if (!tour.hidden) {
          tabs[0].click()
          return
        }
        resetZoom(false)
        tourToggle.setAttribute('aria-pressed', 'true')
        tabs.forEach((tab) => tab.setAttribute('aria-pressed', 'false'))
        screen.src = '/work/' + project.image + '.webp'
        screen.alt = project.name + ' ' + extra.labels[0]
        tour.querySelector('.tour-view')!.append(screen)
        zoom!.parentElement!.hidden = true
        tour.hidden = false
        showStep(0)
      })
      next.addEventListener('click', () => {
        if (stage === extra.tour.length - 1) {
          tabs[0].click()
          tabs[0].focus({ preventScroll: true })
        } else showStep(stage + 1)
      })
      previous.addEventListener('click', () => {
        showStep(stage - 1)
        if (!stage) next.focus({ preventScroll: true })
      })
    }
    tabs.forEach((tab, i) =>
      tab.addEventListener('click', () => {
        resetZoom(false)
        tour.hidden = true
        tourToggle!.setAttribute('aria-pressed', 'false')
        zoom!.parentElement!.hidden = false
        const extra = project.extra!
        const img = dialog.querySelector<HTMLImageElement>('.case-figure img')!
        tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)))
        img.removeAttribute('style')
        zoom!.prepend(img)
        img.src = '/work/' + (i ? extra.src : project.image) + '.webp'
        img.alt = project.name + ' ' + extra.labels[i]
        dialog.querySelector('figcaption')!.textContent = i ? extra.text : project.caption
      }),
    )
    if (!dialog.open) dialog.showModal()
    else dialog.querySelector<HTMLButtonElement>('.next-case')!.focus({ preventScroll: true })
    dialog.scrollTop = 0
  }
  dialog.querySelector('.next-case')!.addEventListener('click', () => open((selected + 1) % count))
  list.forEach((item, index) => {
    item.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' && !dialog.open) select(index)
    })
    item.addEventListener('focus', () => select(index))
    item.addEventListener('click', () => {
      item.focus({ preventScroll: true })
      open(index)
    })
  })
  // Track only one finger. A vertical scroll or pinch belongs to the browser.
  let finger: { x: number; y: number; id: number } | undefined
  let swiped = false
  print.addEventListener('pointerdown', (e) => {
    swiped = false
    finger =
      e.pointerType === 'touch' && e.isPrimary
        ? { x: e.clientX, y: e.clientY, id: e.pointerId }
        : undefined
  })
  print.addEventListener('pointercancel', () => {
    finger = undefined
  })
  print.addEventListener('pointerup', (e) => {
    if (!finger || e.pointerId !== finger.id) return
    const dx = e.clientX - finger.x
    const dy = e.clientY - finger.y
    finger = undefined
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) {
      swiped = true
      step(dx < 0 ? 1 : -1)
    } else if (Math.hypot(dx, dy) < 10) {
      // Chrome may suppress the first compatibility click after a horizontal swipe.
      print.focus({ preventScroll: true })
      open(selected)
    }
  })
  print.addEventListener('click', (e) => {
    if (!dialog.open && (!swiped || e.detail === 0)) {
      print.focus({ preventScroll: true })
      open(selected)
    }
    swiped = false
  })
  document.querySelectorAll<HTMLButtonElement>('[data-detail]').forEach((button) => {
    button.addEventListener('click', () => {
      button.focus({ preventScroll: true })
      open(Number(button.dataset.detail))
    })
  })
  dialog.querySelector('.close-case')!.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (event) => {
    const rect = dialog.getBoundingClientRect()
    if (
      event.target === dialog &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      dialog.close()
  })
}
