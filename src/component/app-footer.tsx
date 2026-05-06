import Image from "next/image";

export default function AppFooter() {
  return (
    <footer className="border-t border-line bg-white px-4 py-2 backdrop-blur md:px-6 xl:px-8">
      <div className="flex justify-center  items-center gap-3 md:grid-cols-[auto_1fr_auto] md:gap-4">
        {/* <div className="flex items-center">
          <Image
            src="/brand/nhq-payable-logo.svg"
            alt="NHQ Payable"
            width={196}
            height={60}
            className="h-9 w-auto md:h-10"
          />
        </div>

        <div className="text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-navy md:justify-self-center">
          NHQ Distributions Internal Use Only
        </div>

        <div className="flex items-center justify-center gap-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-blue md:justify-self-end">
          <span>Privacy Policy</span>
          <span>Terms of Service</span>
        </div> */}

          <div className="flex gap-2 text-sm">
            © Copyrights <span className="text-red-700 font-bold">NHQ Distributions Pvt. Ltd</span> 2026. All rights reserved.
            <a href="#" className="text-red-700 hover:underline font-bold">
               Terms Of Use
            </a>
            | <a href="#" className="text-red-700 hover:underline font-bold">
              Privacy Policy
            </a>
            | 
            <a href="#" className="text-red-700 hover:underline font-bold">
              Confidentiality Terms
            </a>
          </div>

      </div>
    </footer>
  );
}
