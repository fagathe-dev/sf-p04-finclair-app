<?php

declare(strict_types=1);

namespace App\Form;

use App\DTO\ContactRequestDTO;
use App\Enum\ContactSubjectEnum;
use App\Enum\PartnershipTypeEnum;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\CheckboxType;
use Symfony\Component\Form\Extension\Core\Type\EmailType;
use Symfony\Component\Form\Extension\Core\Type\EnumType;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\Extension\Core\Type\UrlType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * Formulaire de contact adaptatif (RF-05.1). Tous les champs sont rendus ; ContactFormUI.ts
 * n'affiche que ceux du motif choisi. Côté serveur, seules les contraintes du motif
 * (groupe de validation) s'appliquent.
 *
 * @extends AbstractType<ContactRequestDTO>
 */
final class ContactType extends AbstractType
{
    /** Champ piège (RG-13) : invisible pour un humain, rempli par les robots */
    public const HONEYPOT_FIELD = 'fax_number';

    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder
            ->add('subject', EnumType::class, [
                'class' => ContactSubjectEnum::class,
                'label' => 'Motif de votre demande',
                'choice_label' => static fn (ContactSubjectEnum $subject): string => $subject->label(),
                'placeholder' => 'Choisissez un motif',
                'attr' => ['data-contact-subject' => true],
            ])
            ->add('fullName', TextType::class, [
                'label' => 'Nom et prénom',
                'attr' => ['autocomplete' => 'name', 'maxlength' => 120],
            ])
            ->add('email', EmailType::class, [
                'label' => 'Adresse e-mail',
                'help' => 'Pour un partenariat, indiquez votre e-mail professionnel.',
                'attr' => ['autocomplete' => 'email', 'maxlength' => 180],
            ])
            ->add('company', TextType::class, [
                'label' => 'Société / marque',
                'required' => false,
                'row_attr' => ['data-contact-field' => 'company'],
                'attr' => ['autocomplete' => 'organization', 'maxlength' => 120],
            ])
            ->add('website', UrlType::class, [
                'label' => 'URL du site',
                'required' => false,
                'default_protocol' => null,
                'row_attr' => ['data-contact-field' => 'website'],
                'attr' => ['placeholder' => 'https://', 'maxlength' => 255, 'pattern' => 'https://.+'],
            ])
            ->add('partnershipType', EnumType::class, [
                'class' => PartnershipTypeEnum::class,
                'label' => 'Type de partenariat',
                'required' => false,
                'placeholder' => 'Choisissez un type',
                'choice_label' => static fn (PartnershipTypeEnum $type): string => $type->label(),
                'row_attr' => ['data-contact-field' => 'partnershipType'],
            ])
            ->add('pageUrl', UrlType::class, [
                'label' => 'URL du simulateur ou du guide concerné',
                'required' => false,
                'default_protocol' => null,
                'row_attr' => ['data-contact-field' => 'pageUrl'],
                'attr' => ['maxlength' => 255],
            ])
            ->add('organization', TextType::class, [
                'label' => 'Organisation (facultatif)',
                'required' => false,
                'row_attr' => ['data-contact-field' => 'organization'],
                'attr' => ['autocomplete' => 'organization', 'maxlength' => 120],
            ])
            ->add('message', TextareaType::class, [
                'label' => 'Message',
                'help' => \sprintf('Entre %d et %d caractères.', ContactRequestDTO::MESSAGE_MIN_LENGTH, ContactRequestDTO::MESSAGE_MAX_LENGTH),
                'attr' => [
                    'rows' => 7,
                    'minlength' => ContactRequestDTO::MESSAGE_MIN_LENGTH,
                    'maxlength' => ContactRequestDTO::MESSAGE_MAX_LENGTH,
                    'data-contact-message' => true,
                ],
            ])
            ->add('consent', CheckboxType::class, [
                'label' => 'J\'accepte que mes données soient utilisées pour traiter ma demande, conformément à la politique de confidentialité.',
                'required' => true,
            ])
            ->add(self::HONEYPOT_FIELD, TextType::class, [
                'mapped' => false,
                'required' => false,
                'label' => 'Ne pas remplir ce champ',
                'row_attr' => ['class' => 'contact-honeypot', 'aria-hidden' => 'true'],
                'attr' => ['tabindex' => '-1', 'autocomplete' => 'off'],
            ]);
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'data_class' => ContactRequestDTO::class,
            'csrf_token_id' => 'contact',
            'attr' => ['novalidate' => 'novalidate', 'data-contact-form' => true],
            'validation_groups' => static function (FormInterface $form): array {
                $subject = $form->getData()?->subject;

                return $subject instanceof ContactSubjectEnum ? ['Default', $subject->value] : ['Default'];
            },
        ]);
    }
}
