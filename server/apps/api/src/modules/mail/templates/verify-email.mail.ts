import { Injectable } from '@nestjs/common';
import {
  html,
  type Mailable,
  type MailContent,
  type MailRenderContext,
} from '@nestjs/mail';

export interface VerifyEmailData {
  /** `<web>/verify-email?token=…` */
  link: string;
}

const TEXT = {
  en: {
    subject: 'Confirm your email address',
    intro:
      'Welcome to AREA! Confirm your email address to finish creating your account:',
    button: 'Confirm my email',
    expiry: 'This link works once and expires in 24 hours.',
    ignore: "If you didn't create an AREA account, you can ignore this email.",
  },
  fr: {
    subject: 'Confirmez votre adresse e-mail',
    intro:
      'Bienvenue sur AREA ! Confirmez votre adresse e-mail pour terminer la création de votre compte :',
    button: 'Confirmer mon e-mail',
    expiry: 'Ce lien ne fonctionne qu’une fois et expire dans 24 heures.',
    ignore: 'Si vous n’avez pas créé de compte AREA, ignorez cet e-mail.',
  },
};

/** Sent after registration: the link that confirms the email address. */
@Injectable()
export class VerifyEmailMail implements Mailable<VerifyEmailData> {
  render(
    { link }: VerifyEmailData,
    { locale }: MailRenderContext,
  ): MailContent {
    const t = locale === 'fr' ? TEXT.fr : TEXT.en;
    return {
      subject: t.subject,
      html: html`<p>${t.intro}</p>
        <p><a href="${link}">${t.button}</a></p>
        <p>${t.expiry}</p>
        <p>${t.ignore}</p>`,
      text: `${t.intro}\n\n${link}\n\n${t.expiry}\n\n${t.ignore}\n`,
    };
  }
}
