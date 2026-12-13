/**
 * Copyright (C) 2009 Ubixum, Inc.
 *
 * This library is free software; you can redistribute it and/or
 * modify it under the terms of the GNU Lesser General Public
 * License as published by the Free Software Foundation; either
 * version 2.1 of the License, or (at your option) any later version.
 *
 * This library is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
 * Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public
 * License along with this library; if not, write to the Free Software
 * Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA  02110-1301  USA
 **/
#include <stdio.h>

#include <fx2regs.h>
#include <fx2macros.h>
#include <serial.h>
#include <delay.h>
#include <autovector.h>
#include <setupdat.h>
#include <eputils.h>

#include <gpif.h>
#include "gpif_waveform.h"

 /* UART is not initialized in this GPIF test. Serial printf would block
  * USB SETUP handling while waiting for the UART transmit flag. */
#define printf(...) ((void)0)

#define GPIF_WAIT_LIMIT 60000u

#define SYNCDELAY SYNCDELAY4
#define REARMVAL 0x80
#define REARM() EP2BCL=REARMVAL



volatile WORD bytes;
volatile __bit gotbuf;
volatile BYTE icount;
volatile __bit got_sud;
DWORD lcount;


static BOOL gpif_wait_idle(void) {
    WORD timeout;

    for (timeout = 0; timeout < GPIF_WAIT_LIMIT; ++timeout) {
        if (GPIFTRIG & 0x80)
            return TRUE;
    }

    GPIFABORT = 0xFF;
    return FALSE;
}

static BOOL gpif_write_byte(BYTE value) {
    if (!gpif_wait_idle())
        return FALSE;

    /* Writing the low data register starts single-write. */
    XGPIFSGLDATLX = value;

    return gpif_wait_idle();
}


static BOOL gpif_read_byte(BYTE* value) {
    BYTE dummy;

    if (!gpif_wait_idle())
        return FALSE;

    /* Dummy read starts single-read; it is not the result. */
    dummy = XGPIFSGLDATLX;
    (void)dummy;

    if (!gpif_wait_idle())
        return FALSE;

    /* Collect the result without starting another read. */
    *value = XGPIFSGLDATLNOX;

    return TRUE;
}

void main(void) {

    REVCTL = 0; // not using advanced endpoint controls

    lcount = 0;
    got_sud = FALSE;
    icount = 0;
    gotbuf = FALSE;
    bytes = 0;

    // renumerate
    RENUMERATE_UNCOND();


    SETCPUFREQ(CLK_48M);
    // SETIF48MHZ();
    // sio0_init(57600);
    /*
    * Internal 48 MHz, IFCLK output enabled,
    * inverted output clock, synchronous GPIF master.
    */
    IFCONFIG = 0xF2; //48Mhz
    // IFCONFIG = 0xB2;    // 30Mhz
    SYNCDELAY;

    USE_USB_INTS();
    ENABLE_SUDAV();
    ENABLE_SOF();
    ENABLE_HISPEED();
    ENABLE_USBRESET();


    // only valid endpoints are 2/6
    EP2CFG = 0xA2; // 10100010      // EP2 is DIR=OUT, TYPE=BULK, SIZE=512, BUF=2x
    SYNCDELAY;
    EP6CFG = 0xE2; // 11100010      // EP6 is DIR=IN, TYPE=BULK, SIZE=512, BUF=2x
    SYNCDELAY;
    EP1INCFG &= ~bmVALID;
    SYNCDELAY;
    EP1OUTCFG &= ~bmVALID;
    SYNCDELAY;
    EP4CFG &= ~bmVALID;
    SYNCDELAY;
    EP8CFG &= ~bmVALID;
    SYNCDELAY;


    // arm ep2
    EP2BCL = 0x80; // write once
    SYNCDELAY;
    EP2BCL = 0x80; // do it again


    /*
    * Loads waveforms and control configuration.
    * In this fx2lib, gpif_init() preserves the clock bits
    * in IFCONFIG; it does not apply InitData[4].
    */
    gpif_init(WaveData, InitData);

    /*
    * PA4 global reset: preload HIGH before enabling output.
    * Other Port A pins retain their settings.
    */
    IOA |= 0x10;
    OEA |= 0x10;
    delay(1);
    IOA &= (BYTE)~0x10;

    EA = 1; // enable interrupts


    while (TRUE) {

        if (got_sud) {
            printf("Handle setupdata\n");
            handle_setupdata();
            got_sud = FALSE;
        }

        if (!(EP2468STAT & bmEP2EMPTY) && !(EP2468STAT & bmEP6FULL)) {
            // EP2 has data, send data to GPIF  
            WORD i;
            bytes = MAKEWORD(EP2BCH, EP2BCL);
            for (i = 0;i < bytes;++i)
                gpif_write_byte(EP2FIFOBUF[i]);

            // delay(50); // give GPIF time to process data

            BYTE value;
            for (i = 0;i < bytes;++i) {
                gpif_read_byte(&value);
                EP6FIFOBUF[i] = value;
            }

            // ARM ep6 out
            EP6BCH = MSB(bytes);
            SYNCDELAY;
            EP6BCL = LSB(bytes);

            REARM(); // ep2
            //printf ( "Re-Armed ep2\n" );

        }
    }

}

// copied routines from setupdat.h

BOOL handle_get_descriptor(void) {
    return FALSE;
}

// value (low byte) = ep
#define VC_EPSTAT 0xB1

BOOL handle_vendorcommand(BYTE cmd) {

    switch (cmd) {

    case VC_EPSTAT:
    {
        __xdata BYTE* pep = ep_addr(SETUPDAT[2]);
        printf("ep %02x\n", *pep);
        if (pep) {
            EP0BUF[0] = *pep;
            EP0BCH = 0;
            EP0BCL = 1;
            return TRUE;
        }
    }
    default:
        printf("Need to implement vendor command: %02x\n", cmd);
    }
    return FALSE;
}

// this firmware only supports 0,0
BOOL handle_get_interface(BYTE ifc, BYTE* alt_ifc) {
    printf("Get Interface\n");
    if (ifc == 0) { *alt_ifc = 0; return TRUE; }
    else { return FALSE; }
}
BOOL handle_set_interface(BYTE ifc, BYTE alt_ifc) {
    printf("Set interface %d to alt: %d\n", ifc, alt_ifc);

    if (ifc == 0 && alt_ifc == 0) {
        // SEE TRM 2.3.7
        // reset toggles
        // Endpoint constants intentionally fold the macro's direction test.
        RESETTOGGLE(0x02);
        RESETTOGGLE(0x86);
        // restore endpoints to default condition
        RESETFIFO(0x02);
        EP2BCL = 0x80;
        SYNCDELAY;
        EP2BCL = 0X80;
        SYNCDELAY;
        RESETFIFO(0x86);
        return TRUE;
    }
    else
        return FALSE;
}

// get/set configuration
BYTE handle_get_configuration(void) {
    return 1;
}
BOOL handle_set_configuration(BYTE cfg) {
    return cfg == 1 ? TRUE : FALSE; // we only handle cfg 1
}


// copied usb jt routines from usbjt.h
void sudav_isr(void) __interrupt(SUDAV_ISR) {

    got_sud = TRUE;
    CLEAR_SUDAV();
}

__xdata WORD sofct = 0;
void sof_isr(void) __interrupt(SOF_ISR) __using(1) {
    ++sofct;
    if (sofct == 8000) { // about 8000 sof interrupts per second at high speed
        sofct = 0;
    }
    CLEAR_SOF();
}

void usbreset_isr(void) __interrupt(USBRESET_ISR) {
    handle_hispeed(FALSE);
    CLEAR_USBRESET();
}
void hispeed_isr(void) __interrupt(HISPEED_ISR) {
    handle_hispeed(TRUE);
    CLEAR_HISPEED();
}

