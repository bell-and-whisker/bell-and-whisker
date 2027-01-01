# Spanish review checklist

A person should review the Spanish strings before `TRANSLATION_REVIEWED` is set to true in `src/i18n/language.ts`. Until then, Spanish mode shows this banner:

> Traducción en revisión: esta versión en español aún no ha sido revisada por una persona.

## Terminology

Use neutral Latin American introductory-statistics wording:

| English | Spanish |
|---|---|
| mean | media |
| median | mediana |
| standard deviation | desviación estándar |
| confidence interval | intervalo de confianza |
| P-value | valor P |
| hypothesis test | prueba de hipótesis |
| fail to reject | no rechazar |
| outlier | valor atípico |

Do not use “aceptar H0” or “demostrar” for a test result.

## Screens to check

- [ ] Every top menu and menu item
- [ ] Inference dialogs, including the null-value warning and the Conditions panel
- [ ] Interpretation sentences for intervals, tests, chi-square, ANOVA, and regression
- [ ] Graph titles, descriptions, and suggested alt text
- [ ] Status announcements, including projector mode
- [ ] The review banner, its English description, and the dismiss button
- [ ] `lang="es"` on the document while Spanish is selected
- [ ] Switching back to English restores `lang="en"`

## After review

Record the reviewer and date here, then set `TRANSLATION_REVIEWED` to true.
